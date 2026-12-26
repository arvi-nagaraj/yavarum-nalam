import { beforeAll, describe, expect, it } from "vitest";
import {
  callAs,
  createLogin,
  createTestDatabase,
  runAs,
  type Login,
} from "@/tests/supabase/test-database";
import { RELATIONS } from "@/shared/relations";
import type { PGlite } from "@electric-sql/pglite";

let database: PGlite;

beforeAll(async () => {
  database = await createTestDatabase();
});

async function createFamily() {
  const admin = await createLogin(database);
  await callAs(database, admin, "create_family", { family_name: "A", person_name: "Priya" });

  return admin;
}

async function startRun(login: Login) {
  const [row] = await callAs(database, login, "start_ai_run", { pipeline: "voice", model: "any" });

  return String(row.start_ai_run);
}

async function addRuns(login: { id: string }, count: number, startedAt = "now()") {
  await database.query(
    `insert into ai_runs (family_id, person_id, pipeline, model, created_at)
     select family_id, id, 'voice', 'any', ${startedAt}
     from people, generate_series(1, $2) where user_id = $1`,
    [login.id, count],
  );
}

describe("AI runs", () => {
  it("are counted, and stop at 40 a day for one person", async () => {
    const admin = await createFamily();
    await addRuns(admin, 39);
    await startRun(admin);

    await expect(startRun(admin)).rejects.toThrow("limit_reached");
  });

  it("start again the next day", async () => {
    const admin = await createFamily();
    await addRuns(admin, 60, "now() - interval '25 hours'");

    await expect(startRun(admin)).resolves.toBeTruthy();
  });

  it("stop at 100 a day for a family", async () => {
    const admin = await createFamily();
    await callAs(database, admin, "add_people", {
      new_people: JSON.stringify([{ name: "Appa" }]),
      has_agreed: true,
    });
    await database.query(
      `insert into ai_runs (family_id, person_id, pipeline, model)
       select other.family_id, other.id, 'voice', 'any'
       from people as admin
       join people as other on other.family_id = admin.family_id and other.id <> admin.id,
       generate_series(1, 100)
       where admin.user_id = $1`,
      [admin.id],
    );

    await expect(startRun(admin)).rejects.toThrow("limit_reached");
  });

  it("need a family, and a login", async () => {
    await expect(startRun(await createLogin(database))).rejects.toThrow("no_family");
    await expect(startRun(null)).rejects.toThrow("permission denied");
  });

  it("can be finished only by the person who started them, and only once", async () => {
    const admin = await createFamily();
    const runId = await startRun(admin);
    const finish = (login: Login, errorCode: string | null) =>
      callAs(database, login, "finish_ai_run", {
        run_id: runId,
        milliseconds: 5,
        error_code: errorCode,
      });

    await finish(await createFamily(), "other");
    await finish(admin, null);
    await finish(admin, "late");
    const { rows } = await database.query("select result, error_code from ai_runs where id = $1", [
      runId,
    ]);

    expect(rows).toEqual([{ result: "ok", error_code: null }]);
  });

  it("can't be read by anyone", async () => {
    const admin = await createFamily();

    await expect(runAs(database, admin, "select * from ai_runs")).rejects.toThrow(
      "permission denied",
    );
  });
});

describe("adding several people", () => {
  const add = (login: Login, people: unknown, hasAgreed = true) =>
    callAs(database, login, "add_people", {
      new_people: JSON.stringify(people),
      has_agreed: hasAgreed,
    });

  it("accepts every relation on the screen", async () => {
    const admin = await createFamily();
    const people = RELATIONS.map((relation) => ({ name: relation, relation }));
    // At most 20 people can be added at once.
    await add(admin, people.slice(0, 20));
    await add(admin, people.slice(20));
    const { rows } = await runAs(database, admin, "select relation from nudges");

    expect(rows.map((row) => row.relation).sort()).toEqual([...RELATIONS].sort());
  });

  it("saves nobody when one of them is wrong", async () => {
    const admin = await createFamily();

    await expect(add(admin, [{ name: "Appa" }, { name: "Paati", phone: "12" }])).rejects.toThrow(
      "violates",
    );
    const { rows } = await runAs(database, admin, "select name from people");
    expect(rows).toEqual([{ name: "Priya" }]);
  });

  it("needs agreement, an admin, and a real list", async () => {
    const admin = await createFamily();

    await expect(add(admin, [{ name: "Appa" }], false)).rejects.toThrow("agreement_needed");
    await expect(add(admin, [])).rejects.toThrow("invalid_request");
    await expect(add(admin, { name: "Appa" })).rejects.toThrow("invalid_request");
    await expect(add(await createLogin(database), [{ name: "Appa" }])).rejects.toThrow(
      "not_allowed",
    );
  });
});
