// A small PostgreSQL inside the tests, with every migration applied. It has no Supabase sign-in,
// storage or timers, so the few parts of sign-in and storage that the rules use are copied here.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS_FOLDER = join(process.cwd(), "supabase/migrations");

// Supabase projects can open every new table and function to the API. The tests start that way,
// so they fail if a migration forgets to close something.
const SUPABASE_PARTS = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.jwt() returns jsonb language sql stable as
    $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as
    $$ select (auth.jwt() ->> 'sub')::uuid $$;

  create schema storage;
  create table storage.buckets (
    id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id), name text, unique (bucket_id, name)
  );
  alter table storage.objects enable row level security;
  grant select, insert, update, delete on storage.objects to anon, authenticated;

  grant usage on schema auth, storage, public to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public
    grant execute on functions to anon, authenticated, service_role;
`;

export type Login = { id: string; isAnonymous: boolean } | null;
type Row = Record<string, unknown>;

export async function createTestDatabase() {
  const database = new PGlite();
  await database.exec(SUPABASE_PARTS);

  for (const fileName of readdirSync(MIGRATIONS_FOLDER).sort()) {
    await database.exec(readFileSync(join(MIGRATIONS_FOLDER, fileName), "utf8"));
  }

  return database;
}

export async function createLogin(database: PGlite, { isAnonymous = false } = {}) {
  const id = crypto.randomUUID();
  await database.query("insert into auth.users (id) values ($1)", [id]);

  return { id, isAnonymous };
}

/** Runs one statement the way the API does: as a signed-in person, or as a visitor for null. */
export async function runAs(database: PGlite, login: Login, sql: string, values: unknown[] = []) {
  return database.transaction(async (transaction) => {
    const claims = login ? { sub: login.id, is_anonymous: login.isAnonymous } : {};
    await transaction.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify(claims),
    ]);
    await transaction.exec(`set local role ${login ? "authenticated" : "anon"}`);
    const result = await transaction.query<Row>(sql, values);

    return { rows: result.rows, changedRows: result.affectedRows ?? 0 };
  });
}

/** Calls a function by its parameter names, as supabase.rpc() does. */
export async function callAs(
  database: PGlite,
  login: Login,
  functionName: string,
  parameters: Row,
) {
  const names = Object.keys(parameters);
  const list = names.map((name, index) => `${name} => $${index + 1}`).join(", ");
  const { rows } = await runAs(
    database,
    login,
    `select * from public.${functionName}(${list})`,
    Object.values(parameters),
  );

  return rows;
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
