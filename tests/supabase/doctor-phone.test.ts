import { beforeAll, expect, it } from "vitest";
import {
  callAs,
  createLogin,
  createTestDatabase,
  type Login,
} from "@/tests/supabase/test-database";
import type { PGlite } from "@electric-sql/pglite";

let database: PGlite;

beforeAll(async () => {
  database = await createTestDatabase();
});

async function createFamilyWithDoctor() {
  const admin = await createLogin(database);
  const member = await createLogin(database);
  await callAs(database, admin, "create_family", { family_name: "A", person_name: "Priya" });
  await callAs(database, admin, "add_people", {
    new_people: JSON.stringify([{ name: "Appa" }]),
    has_agreed: true,
  });
  await database.query(
    `update people set user_id = $1
     where name = 'Appa' and family_id = (select family_id from people where user_id = $2)`,
    [member.id, admin.id],
  );
  const { rows } = await database.query<{ id: string }>(
    `insert into doctors (family_id, name)
     select family_id, 'Dr. Meena' from people where user_id = $1 returning id`,
    [admin.id],
  );

  return { admin, member, doctorId: rows[0].id };
}

async function savePhone(login: Login, doctorId: string, phone: string) {
  await callAs(database, login, "save_doctor_phone", { doctor_id: doctorId, phone });
  const { rows } = await database.query("select phone from doctors where id = $1", [doctorId]);
  return rows[0];
}

it("lets anyone in the family add a missing number, and only the admin change it", async () => {
  const { admin, member, doctorId } = await createFamilyWithDoctor();

  expect(await savePhone(member, doctorId, " 0452 000 0001 ")).toEqual({ phone: "0452 000 0001" });
  await expect(savePhone(member, doctorId, "0452 000 0002")).rejects.toThrow("not_allowed");
  expect(await savePhone(admin, doctorId, "0452 000 0002")).toEqual({ phone: "0452 000 0002" });
});

it("refuses another family, a visitor, and text with no number", async () => {
  const { admin, doctorId } = await createFamilyWithDoctor();
  const other = await createFamilyWithDoctor();

  await expect(savePhone(other.admin, doctorId, "0452 000 0001")).rejects.toThrow("not_allowed");
  await expect(savePhone(null, doctorId, "0452 000 0001")).rejects.toThrow("permission denied");
  await expect(savePhone(admin, doctorId, "at the desk")).rejects.toThrow("invalid_request");
});
