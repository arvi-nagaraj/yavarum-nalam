// Runs SQL on the linked Supabase project with the Supabase command tool.
// It uses that tool's own login, so these scripts never need a key.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function runSupabase(args) {
  try {
    return execFileSync("npx", ["supabase", ...args], { encoding: "utf8", stdio: "pipe" });
  } catch (error) {
    // The whole error repeats the SQL, so only the tool's own message is shown.
    const message = `${error.stdout ?? ""}\n${error.stderr ?? ""}`.trim();
    throw new Error(`Supabase refused:\n${message.slice(0, 800)}`, { cause: error.code });
  }
}

/** Gives the rows. "isReadOnly" makes a change impossible. */
export function queryDatabase(sql, { isReadOnly = false } = {}) {
  const folder = mkdtempSync(join(tmpdir(), "yavarum-nalam-"));
  const file = join(folder, "query.sql");

  try {
    writeFileSync(file, sql, { mode: 0o600 });
    const permission = isReadOnly ? "--read-only" : "--yes";
    const output = runSupabase(["db", "query", "--remote", permission, "--file", file]);
    const start = output.indexOf("{");
    return start === -1 ? [] : (JSON.parse(output.slice(start)).rows ?? []);
  } finally {
    rmSync(folder, { recursive: true });
  }
}

/** Puts a value in SQL as JSON. The random mark can't appear in the value, so it can't end early. */
export function toSqlJson(value) {
  const mark = `$json_${crypto.randomUUID().replaceAll("-", "")}$`;
  return `${mark}${JSON.stringify(value)}${mark}::jsonb`;
}

/** The only family, or the one named with --family. Null when there is none. */
export function findFamily(wantedId) {
  const families = queryDatabase(
    `select family.id, family.name,
       (select count(*)::int from public.records where family_id = family.id) as papers,
       (select user_id from public.people where family_id = family.id and role = 'admin') as admin_login,
       (select jsonb_agg(jsonb_build_object(
          'id', person.id, 'name', person.name, 'full_name', person.full_name, 'phone', person.phone,
          'relation', case when person.role = 'admin' then 'me' else nudge.relation end
        ) order by person.role, person.created_at)
        from public.people as person
        left join public.people as admin on admin.family_id = family.id and admin.role = 'admin'
        left join public.nudges as nudge on nudge.owner_id = admin.id and nudge.about_id = person.id
        where person.family_id = family.id and person.removed_at is null) as people
     from public.families as family order by family.created_at`,
    { isReadOnly: true },
  );

  if (!wantedId && families.length > 1) {
    const list = families.map(({ id, name }) => `  --family ${id}   ${name}`).join("\n");
    throw new Error(`There is more than one family. Say which one:\n${list}`);
  }

  const family = wantedId ? families.find(({ id }) => id === wantedId) : families[0];

  if (wantedId && !family) {
    throw new Error("No family has that ID.");
  }

  return family ?? null;
}
