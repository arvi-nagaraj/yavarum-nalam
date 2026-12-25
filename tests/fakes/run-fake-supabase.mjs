// A stand-in for Supabase sign-in, so tests never use Google or the real project.
// It signs its tokens properly, so the app's own signature check really runs.

import { createServer } from "node:http";
import { generateKeyPairSync, sign } from "node:crypto";
import { json } from "node:stream/consumers";

const PORT = 3102;
const ADDRESS = `http://127.0.0.1:${PORT}/auth/v1`;
const KEY_ID = "test-key";
const TOKEN_SECONDS = 3600;
const USER = {
  id: "00000000-0000-4000-8000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  user_metadata: { full_name: "Priya R" },
};

const { publicKey, privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
let renewals = 0;

const server = createServer(async (request, response) => {
  const { pathname, searchParams } = new URL(request.url, ADDRESS);

  if (pathname === "/auth/v1/authorize") {
    // Google would ask here. This says yes at once.
    const callback = new URL(searchParams.get("redirect_to"));
    callback.searchParams.set("code", "good-code");
    response.writeHead(302, { Location: callback.href }).end();
    return;
  }

  if (pathname === "/auth/v1/token") {
    const { auth_code: code } = await json(request);
    const isAllowed = searchParams.get("grant_type") === "refresh_token" || code === "good-code";
    sendJson(response, isAllowed ? 200 : 400, isAllowed ? createSession() : { code: "bad_code" });
    return;
  }

  if (pathname === "/auth/v1/.well-known/jwks.json") {
    const key = { ...publicKey.export({ format: "jwk" }), kid: KEY_ID, alg: "ES256", use: "sig" };
    sendJson(response, 200, { keys: [{ ...key, key_ops: ["verify"] }] });
    return;
  }

  // Signing out, and the check that this server is ready.
  response.writeHead(pathname === "/auth/v1/logout" ? 204 : 200).end();
});

server.listen(PORT, "127.0.0.1", () => console.info(`Fake Supabase is on port ${PORT}`));

function createSession() {
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + TOKEN_SECONDS;
  renewals += 1;

  return {
    access_token: createToken({ ...USER, sub: USER.id, iss: ADDRESS, iat: now, exp: expiresAt }),
    refresh_token: `refresh-${renewals}`,
    token_type: "bearer",
    expires_in: TOKEN_SECONDS,
    expires_at: expiresAt,
    user: USER,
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
