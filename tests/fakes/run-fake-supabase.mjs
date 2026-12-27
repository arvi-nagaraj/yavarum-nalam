// A stand-in for Supabase, so tests never use Google or the real project.
// It signs its tokens properly, so the app's own signature check really runs. Behind it is a small
// PostgreSQL with our real migrations, so the access rules and functions really run too.

import { createServer } from "node:http";
import { generateKeyPairSync, randomUUID, sign } from "node:crypto";
import { buffer, json } from "node:stream/consumers";
import { callAs, createLogin, createTestDatabase, runAs } from "../supabase/test-database.ts";

const PORT = 3102;
const ADDRESS = `http://127.0.0.1:${PORT}/auth/v1`;
const KEY_ID = "test-key";
const TOKEN_SECONDS = 3600;

const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
const database = await createTestDatabase();
/** Which login each sign-in code and refresh token belongs to. */
const loginsByCode = new Map();
const storedFiles = new Map();

const server = createServer(async (request, response) => {
  const { pathname, searchParams } = new URL(request.url, ADDRESS);

  if (pathname === "/auth/v1/authorize") {
    // Google would ask here. This says yes at once, with a new person each time.
    const code = randomUUID();
    loginsByCode.set(code, await createLogin(database));
    const callback = new URL(searchParams.get("redirect_to"));
    callback.searchParams.set("code", code);
    response.writeHead(302, { Location: callback.href }).end();
    return;
  }

  if (pathname === "/auth/v1/signup") {
    const login = await createLogin(database, { isAnonymous: true });
    sendJson(response, 200, createSession(login));
    return;
  }

  if (pathname === "/auth/v1/token") {
    const { auth_code: code, refresh_token: refreshToken } = await json(request);
    const login = loginsByCode.get(code ?? refreshToken);
    sendJson(response, login ? 200 : 400, login ? createSession(login) : { code: "bad_code" });
    return;
  }

  if (pathname === "/auth/v1/.well-known/jwks.json") {
    const key = { ...publicKey.export({ format: "jwk" }), kid: KEY_ID, alg: "ES256", use: "sig" };
    sendJson(response, 200, { keys: [{ ...key, key_ops: ["verify"] }] });
    return;
  }

  if (pathname.startsWith("/storage/v1/object/")) {
    const path = decodeURIComponent(pathname.slice("/storage/v1/object/".length));
    await answerFromStorage(request, response, path);
    return;
  }

  if (pathname.startsWith("/rest/v1/")) {
    await answerFromDatabase(request, response, pathname.slice("/rest/v1/".length), searchParams);
    return;
  }

  // Signing out, and the check that this server is ready.
  response.writeHead(pathname === "/auth/v1/logout" ? 204 : 200).end();
});

server.listen(PORT, "127.0.0.1", () => console.info(`Fake Supabase is on port ${PORT}`));

/** Covers only the calls our app makes: database functions, simple reads and simple changes. */
async function answerFromDatabase(request, response, name, searchParams) {
  const login = readLogin(request.headers.authorization);

  try {
    if (name.startsWith("rpc/")) {
      const functionName = name.slice("rpc/".length);
      const rows = await callAs(database, login, functionName, await json(request));
      // Supabase gives a plain value for a function that returns one, and rows for a table.
      const isPlainValue = rows.length === 1 && Object.keys(rows[0]).join() === functionName;
      sendJson(response, 200, isPlainValue ? rows[0][functionName] : rows);
      return;
    }

    const filters = [...searchParams]
      .filter(([, value]) => value === "is.null" || value.startsWith("eq."))
      .map(([column, value]) =>
        value === "is.null" ? `${column} is null` : `${column} = '${value.slice("eq.".length)}'`,
      );
    const where = filters.length > 0 ? ` where ${filters.join(" and ")}` : "";

    if (request.method === "PATCH") {
      const changes = Object.entries(await json(request));
      const columns = changes.map(([column], index) => `${column} = $${index + 1}`).join(", ");
      const values = changes.map(([, value]) => value);
      await runAs(database, login, `update ${name} set ${columns}${where}`, values);
      response.writeHead(204).end();
      return;
    }

    const order = searchParams.get("order")?.replaceAll(".asc", "").replaceAll(".desc", " desc");
    const sql = `select ${searchParams.get("select")} from ${name}${where}`;
    // PostgreSQL writes the JSON, as it does on Supabase, so dates look the same in the tests.
    const { rows } = await runAs(
      database,
      login,
      `select coalesce(jsonb_agg(row), '[]') as list
       from (${order ? `${sql} order by ${order}` : sql}) as row`,
    );
    sendJson(response, 200, rows[0].list);
  } catch (error) {
    sendJson(response, 400, { code: error.code, message: error.message });
  }
}

/** The files stay in memory, and our own storage rules decide who may add, read or remove one. */
async function answerFromStorage(request, response, path) {
  const login = readLogin(request.headers.authorization);
  const name = path.replace(/^papers\//, "");

  try {
    if (request.method === "POST") {
      const form = await new Response(await buffer(request), {
        headers: { "Content-Type": request.headers["content-type"] },
      }).formData();
      const file = [...form.values()].find((value) => typeof value !== "string");
      await runAs(
        database,
        login,
        "insert into storage.objects (bucket_id, name) values ('papers', $1)",
        [name],
      );
      storedFiles.set(name, Buffer.from(await file.arrayBuffer()));
      sendJson(response, 200, { Key: path, Id: randomUUID() });
      return;
    }

    if (request.method === "DELETE") {
      const { prefixes } = await json(request);
      const { rows } = await runAs(
        database,
        login,
        "delete from storage.objects where name = any($1) returning name",
        [prefixes],
      );
      sendJson(response, 200, rows);
      return;
    }

    const { rows } = await runAs(
      database,
      login,
      "select name from storage.objects where name = $1",
      [name],
    );
    response.writeHead(rows.length > 0 ? 200 : 400).end(storedFiles.get(rows[0]?.name));
  } catch (error) {
    sendJson(response, 403, { statusCode: "403", error: error.code, message: error.message });
  }
}

/** Real Supabase checks the signature here. These tokens only ever come from this file. */
function readLogin(authorization) {
  const claims = authorization?.split(".")[1];

  if (!claims) {
    return null;
  }

  const { sub, is_anonymous: isAnonymous } = JSON.parse(Buffer.from(claims, "base64url"));
  return { id: sub, isAnonymous };
}

function createSession(login) {
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + TOKEN_SECONDS;
  const refreshToken = randomUUID();
  loginsByCode.set(refreshToken, login);
  const user = {
    id: login.id,
    aud: "authenticated",
    role: "authenticated",
    is_anonymous: login.isAnonymous,
    user_metadata: login.isAnonymous ? {} : { full_name: "Priya R" },
  };

  return {
    access_token: createToken({ ...user, sub: user.id, iss: ADDRESS, iat: now, exp: expiresAt }),
    refresh_token: refreshToken,
    token_type: "bearer",
    expires_in: TOKEN_SECONDS,
    expires_at: expiresAt,
    user,
  };
}

function createToken(claims) {
  const parts = [{ alg: "ES256", typ: "JWT", kid: KEY_ID }, claims];
  const content = parts.map((part) => encode(JSON.stringify(part))).join(".");
  const signature = sign("sha256", Buffer.from(content), {
    key: privateKey,
    dsaEncoding: "ieee-p1363",
  });

  return `${content}.${encode(signature)}`;
}

function encode(value) {
  return Buffer.from(value).toString("base64url");
}

function sendJson(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}
