import { beforeAll, expect, it } from "vitest";
import { callAs, createLogin, createTestDatabase, runAs } from "@/tests/supabase/test-database";
import type { PGlite } from "@electric-sql/pglite";

let database: PGlite;

beforeAll(async () => {
  database = await createTestDatabase();
});

async function startSample() {
  const visitor = await createLogin(database, { isAnonymous: true });
  await callAs(database, visitor, "create_sample_family", { person_language: "ta" });

  return visitor;
}

it("gives each visitor their own copy", async () => {
  const first = await startSample();
  const second = await startSample();
  const firstPeople = await runAs(database, first, "select id from people");
  const secondPeople = await runAs(database, second, "select id from people");

  expect(firstPeople.rows).toHaveLength(4);
  expect(secondPeople.rows).toHaveLength(4);
  expect(firstPeople.rows).not.toContainEqual(secondPeople.rows[0]);
});

it("speaks the visitor's language, but keeps medicine names in English", async () => {
  const visitor = await startSample();
  const { rows } = await runAs(
    database,
    visitor,
    "select name, purpose, used_on, times_written from medicines where used_on is not null",
  );
  const notes = await runAs(database, visitor, "select note from calls where note ~ '[A-Za-z]'");

  expect(rows).toEqual([
    {
      name: "Carboxymethylcellulose",
      purpose: "கண் வறட்சி",
      used_on: "ரெண்டு கண்ணுலயும்",
      times_written: "ஒரு நாளைக்கு 4 தடவை",
    },
  ]);
  expect(notes.rows).toHaveLength(0);
});

it("is only for a visitor without an account or a family", async () => {
  const visitor = await startSample();
  const account = await createLogin(database);

  await expect(callAs(database, visitor, "create_sample_family", {})).rejects.toThrow(
    "already_in_family",
  );
  await expect(callAs(database, account, "create_sample_family", {})).rejects.toThrow(
    "not_allowed",
  );
});

it("lets a visitor add 3 papers a day", async () => {
  const visitor = await startSample();
  const { rows } = await runAs(database, visitor, "select id from people limit 1");
  const paper = { person_id: rows[0].id, file_type: "image/jpeg" };

  for (let count = 0; count < 3; count += 1) {
    await callAs(database, visitor, "add_paper", paper);
  }

  await expect(callAs(database, visitor, "add_paper", paper)).rejects.toThrow("limit_reached");
});

it("keeps a full day of visitors from stopping a real family", async () => {
  const visitor = await startSample();
  const admin = await createLogin(database);
  await callAs(database, admin, "create_family", { family_name: "A", person_name: "Priya" });
  await database.query(
    `insert into records (family_id, person_id, uploaded_by, file_type)
     select person.family_id, person.id, person.id, 'image/jpeg'
     from people as person, generate_series(1, 50)
     where person.user_id = $1`,
    [visitor.id],
  );
  await database.query(
    `insert into ai_runs (family_id, person_id, pipeline, model)
     select person.family_id, person.id, 'ask', 'model'
     from people as person, generate_series(1, 500)
     where person.user_id = $1`,
    [visitor.id],
  );
  const ask = { pipeline: "ask", model: "model" };
  const { rows } = await runAs(database, admin, "select id from people");

  await expect(callAs(database, await startSample(), "start_ai_run", ask)).rejects.toThrow(
    "limit_reached",
  );
  await callAs(database, admin, "start_ai_run", ask);
  await callAs(database, admin, "add_paper", { person_id: rows[0].id, file_type: "image/jpeg" });
});

it("clears copies older than a day, and no real family", async () => {
  const oldVisitor = await startSample();
  const admin = await createLogin(database);
  await callAs(database, admin, "create_family", { family_name: "A", person_name: "Priya" });
  await database.query("update families set created_at = now() - interval '2 days'");
  await startSample();

  expect((await runAs(database, oldVisitor, "select id from people")).rows).toHaveLength(0);
  expect((await runAs(database, admin, "select id from people")).rows).toHaveLength(1);
});
