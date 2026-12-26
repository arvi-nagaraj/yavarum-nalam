import { beforeAll, describe, expect, it } from "vitest";
import {
  callAs,
  createLogin,
  createTestDatabase,
  runAs,
  type Login,
} from "@/tests/supabase/test-database";
import type { PGlite } from "@electric-sql/pglite";

const READ = "select questions, made_from from ready_questions";
const OLD_HASH = "a".repeat(64);
const NEW_HASH = "b".repeat(64);

let database: PGlite;

beforeAll(async () => {
  database = await createTestDatabase();
});

async function createFamily() {
  const admin = await createLogin(database);
  await callAs(database, admin, "create_family", { family_name: "A", person_name: "Priya" });

  return admin;
}

async function save(login: Login, madeFrom: string, text: string, language = "en") {
  const questions = JSON.stringify([{ person_id: "one", text }]);
  await callAs(database, login, "save_ready_questions", {
    made_from: madeFrom,
    questions,
    question_language: language,
  });
}

describe("ready questions", () => {
  it("are replaced by newer ones, and stay inside one family", async () => {
    const [ours, theirs] = [await createFamily(), await createFamily()];
    await save(ours, OLD_HASH, "Old?");
    await save(ours, NEW_HASH, "New?");
    await save(theirs, OLD_HASH, "Theirs?");

    expect((await runAs(database, ours, READ)).rows).toEqual([
      { questions: [{ person_id: "one", text: "New?" }], made_from: NEW_HASH },
    ]);
    expect((await runAs(database, theirs, READ)).rows).toHaveLength(1);
  });

  it("are kept apart for each language", async () => {
    const admin = await createFamily();
    await save(admin, OLD_HASH, "English?");
    await save(admin, OLD_HASH, "தமிழ்?", "ta");

    expect((await runAs(database, admin, READ)).rows).toHaveLength(2);
    await expect(save(admin, OLD_HASH, "Any?", "fr")).rejects.toThrow("check");
  });

  it("need a family and a login", async () => {
    await expect(save(await createLogin(database), OLD_HASH, "Any?")).rejects.toThrow("no_family");
    await expect(save(null, OLD_HASH, "Any?")).rejects.toThrow("permission denied");
    await expect(runAs(database, null, READ)).rejects.toThrow("permission denied");
  });

  it("can be changed only through the function", async () => {
    const admin = await createFamily();
    await save(admin, OLD_HASH, "Any?");

    await expect(runAs(database, admin, "delete from ready_questions")).rejects.toThrow(
      "permission denied",
    );
    await expect(
      runAs(database, admin, "update ready_questions set questions = '[]'"),
    ).rejects.toThrow("permission denied");
  });

  it("and reading aloud are counted in the daily AI limit", async () => {
    const admin = await createFamily();

    for (const pipeline of ["home", "speech"]) {
      const run = { pipeline, model: "any" };
      await expect(callAs(database, admin, "start_ai_run", run)).resolves.toHaveLength(1);
    }
  });
});
