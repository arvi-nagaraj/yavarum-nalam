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

it("clears copies older than a day, and no real family", async () => {
  const oldVisitor = await startSample();
  const admin = await createLogin(database);
  await callAs(database, admin, "create_family", { family_name: "A", person_name: "Priya" });
  await database.query("update families set created_at = now() - interval '2 days'");
  await startSample();

  expect((await runAs(database, oldVisitor, "select id from people")).rows).toHaveLength(0);
  expect((await runAs(database, admin, "select id from people")).rows).toHaveLength(1);
});
