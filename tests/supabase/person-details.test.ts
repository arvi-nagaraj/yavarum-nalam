import { beforeAll, expect, it } from "vitest";
import {
  callAs,
  createLogin,
  createTestDatabase,
  type Login,
} from "@/tests/supabase/test-database";
import type { PGlite } from "@electric-sql/pglite";

const DETAILS = {
  full_name: " Akhila K ",
  birth_year: 1958,
  sex: "female",
  blood_group: "O+",
  allergies: " Penicillin ",
  conditions: "",
};
let database: PGlite;

beforeAll(async () => {
  database = await createTestDatabase();
});

async function createFamily() {
  const admin = await createLogin(database);
  const member = await createLogin(database);
  await callAs(database, admin, "create_family", { family_name: "A", person_name: "Priya" });
  await callAs(database, admin, "add_people", {
    new_people: JSON.stringify([{ name: "Paati" }, { name: "Appa" }]),
    has_agreed: true,
  });
  const { rows } = await database.query<{ id: string; name: string }>(
    `select id, name from people
     where family_id = (select family_id from people where user_id = $1)`,
    [admin.id],
  );
  const findId = (name: string) => rows.find((row) => row.name === name)?.id ?? "";
  await database.query("update people set user_id = $1 where id = $2", [member.id, findId("Appa")]);

  return { admin, member, paatiId: findId("Paati"), appaId: findId("Appa") };
}

async function save(login: Login, personId: string, changes = {}) {
  await callAs(database, login, "save_person_details", {
    person_id: personId,
    ...DETAILS,
    ...changes,
  });
  const { rows } = await database.query(
    "select full_name, birth_year, sex, blood_group, allergies, conditions from people where id = $1",
    [personId],
  );
  return rows[0];
}

it("lets the admin fill in anyone, and a member only themselves", async () => {
  const { admin, member, paatiId, appaId } = await createFamily();
  const saved = { ...DETAILS, full_name: "Akhila K", allergies: "Penicillin", conditions: null };

  expect(await save(admin, paatiId)).toEqual(saved);
  expect(await save(member, appaId)).toEqual(saved);
  await expect(save(member, paatiId)).rejects.toThrow("not_allowed");
});

it("refuses another family, a visitor and impossible values", async () => {
  const { admin, paatiId } = await createFamily();
  const other = await createFamily();

  await expect(save(other.admin, paatiId)).rejects.toThrow("not_allowed");
  await expect(save(null, paatiId)).rejects.toThrow("permission denied");
  await expect(save(admin, paatiId, { birth_year: 2090 })).rejects.toThrow("invalid_request");
  await expect(save(admin, paatiId, { blood_group: "Z" })).rejects.toThrow("check constraint");
});

it("corrects a full name that came from someone else's paper", async () => {
  const { admin, paatiId } = await createFamily();
  await database.query("update people set full_name = 'Ramesh K' where id = $1", [paatiId]);

  expect(await save(admin, paatiId)).toMatchObject({ full_name: "Akhila K" });
  expect(await save(admin, paatiId, { full_name: " " })).toMatchObject({ full_name: null });
});
