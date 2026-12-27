import { beforeAll, describe, expect, it } from "vitest";
import {
  callAs,
  createLogin,
  createTestDatabase,
  hashToken,
  runAs,
  type Login,
} from "@/tests/supabase/test-database";
import type { PGlite } from "@electric-sql/pglite";

let database: PGlite;

beforeAll(async () => {
  database = await createTestDatabase();
});

const save = (login: Login, aboutId: unknown) =>
  callAs(database, login, "save_sunday_letter", {
    made_from: "a".repeat(64),
    body: "All is well.",
    about_id: aboutId,
  });
const countLetters = async (login: Login) =>
  (await runAs(database, login, "select body from sunday_letters")).rows.length;

describe("Sunday letters", () => {
  it("are read by one person only, even inside their family", async () => {
    const admin = await createLogin(database);
    await callAs(database, admin, "create_family", { family_name: "A", person_name: "Priya" });
    const [{ add_person: arjunId }] = await callAs(database, admin, "add_person", {
      person_name: "Arjun",
      relation: "brother",
      has_agreed: true,
    });
    const token = crypto.randomUUID();
    await callAs(database, admin, "create_invite", {
      person_id: arjunId,
      token_hash: hashToken(token),
    });
    const member = await createLogin(database);
    await callAs(database, member, "accept_invite", { invite_token: token });
    const stranger = await createLogin(database);
    await callAs(database, stranger, "create_family", { family_name: "B", person_name: "Meena" });

    await save(admin, arjunId);

    expect(await countLetters(admin)).toBe(1);
    expect(await countLetters(member)).toBe(0);
    expect(await countLetters(stranger)).toBe(0);
    await expect(save(stranger, arjunId)).rejects.toThrow("foreign key");
    await expect(
      runAs(database, admin, "update sunday_letters set body = 'Changed'"),
    ).rejects.toThrow("permission denied");
  });
});
