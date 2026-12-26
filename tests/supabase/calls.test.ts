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

/** Priya is the admin, and Arjun has joined with a link. */
async function createFamily() {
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

  return { admin, member, arjunId: String(arjunId), priyaId: await findId(admin, "Priya") };
}

async function findId(login: Login, name: string) {
  const { rows } = await runAs(database, login, "select id from people where name = $1", [name]);
  return String(rows[0].id);
}

async function recordCall(login: Login, aboutId: string) {
  const [{ record_call: callId }] = await callAs(database, login, "record_call", {
    about_id: aboutId,
  });
  return String(callId);
}

const saveNote = (login: Login, callId: string, note: string) =>
  callAs(database, login, "save_call_note", { call_id: callId, note });
const readNotes = async (login: Login) =>
  (await runAs(database, login, "select note from calls")).rows;

describe("calls", () => {
  it("are saved once a day, and read by the whole family only", async () => {
    const [ours, theirs] = [await createFamily(), await createFamily()];
    const callId = await recordCall(ours.member, ours.priyaId);

    expect(await recordCall(ours.member, ours.priyaId)).toBe(callId);
    await saveNote(ours.member, callId, " She slept well. ");
    expect(await readNotes(ours.admin)).toEqual([{ note: "She slept well." }]);
    expect(await readNotes(theirs.admin)).toEqual([]);
    await expect(runAs(database, null, "select note from calls")).rejects.toThrow();
  });

  it("can't be to oneself, or to another family", async () => {
    const [ours, theirs] = [await createFamily(), await createFamily()];

    await expect(recordCall(ours.member, ours.arjunId)).rejects.toThrow("person_not_found");
    await expect(recordCall(ours.member, theirs.priyaId)).rejects.toThrow("person_not_found");
  });

  it("can't be written without our functions", async () => {
    const { member, priyaId } = await createFamily();
    await recordCall(member, priyaId);

    await expect(runAs(database, member, "update calls set note = 'x'")).rejects.toThrow();
    await expect(runAs(database, member, "delete from calls")).rejects.toThrow();
  });

  it("let only the caller undo, and only without a note", async () => {
    const { admin, member, priyaId } = await createFamily();
    const callId = await recordCall(member, priyaId);
    const undo = (login: Login) => callAs(database, login, "undo_call", { call_id: callId });

    await expect(undo(admin)).rejects.toThrow("not_allowed");
    await saveNote(member, callId, "She slept well.");
    await expect(undo(member)).rejects.toThrow("not_allowed");
    await saveNote(member, callId, "");
    await undo(member);
    expect(await readNotes(member)).toEqual([]);
  });

  it("let the admin remove a note, but not change it", async () => {
    const [{ admin, member, priyaId }, theirs] = [await createFamily(), await createFamily()];
    const callId = await recordCall(member, priyaId);
    await saveNote(member, callId, "She slept well.");

    await expect(saveNote(admin, callId, "Changed")).rejects.toThrow("not_allowed");
    await expect(saveNote(theirs.admin, callId, "")).rejects.toThrow("not_allowed");
    await saveNote(admin, callId, "");
    expect(await readNotes(member)).toEqual([{ note: null }]);
  });
});
