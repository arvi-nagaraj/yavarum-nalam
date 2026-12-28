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

type Family = Awaited<ReturnType<typeof createFamily>>;

let database: PGlite;

beforeAll(async () => {
  database = await createTestDatabase();
});

/** Priya, who is the admin, with Appa, who has joined, and Paati. */
async function createFamily() {
  const admin = await createLogin(database);
  await callAs(database, admin, "create_family", { family_name: "A", person_name: "Priya" });
  await callAs(database, admin, "add_people", {
    new_people: JSON.stringify([{ name: "Appa" }, { name: "Paati" }]),
    has_agreed: true,
  });
  const { rows } = await runAs(database, admin, "select id, name, family_id from people");
  const findId = (name: string) => String(rows.find((row) => row.name === name)?.id);

  const member = await createLogin(database, { isAnonymous: true });
  const token = crypto.randomUUID();
  await callAs(database, admin, "create_invite", {
    person_id: findId("Appa"),
    token_hash: hashToken(token),
  });
  await callAs(database, member, "accept_invite", { invite_token: token });

  return {
    admin,
    member,
    familyId: String(rows[0].family_id),
    paatiId: findId("Paati"),
    appaId: findId("Appa"),
  };
}

async function addPaper(login: Login, personId: string) {
  const [row] = await callAs(database, login, "add_paper", {
    person_id: personId,
    file_type: "image/jpeg",
  });

  return String(row.add_paper);
}

function daysAgo(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

const AMLODIPINE = { name: "Amlodipine", strength: "5 mg", times: ["morning"], food: "after" };
const ATORVASTATIN = { name: "Atorvastatin", strength: "10 mg", times: ["night"] };
const DR_KUMAR = JSON.stringify({ name: "Dr. Kumar", hospital: "Nalam Clinic" });

async function savePrescription(family: Family, details: Record<string, unknown> = {}) {
  const recordId = await addPaper(family.admin, family.paatiId);
  const { medicines = [AMLODIPINE], ...others } = details;
  await callAs(database, family.admin, "confirm_prescription", {
    record_id: recordId,
    person_id: family.paatiId,
    document_date: daysAgo(10),
    medicines: JSON.stringify(medicines),
    ...others,
  });

  return recordId;
}

async function saveReport(family: Family, details: Record<string, unknown> = {}) {
  const recordId = await addPaper(family.admin, family.paatiId);
  const {
    results = [{ kind: "lab", label: "Urine protein", value_written: "Negative" }],
    ...others
  } = details;
  await callAs(database, family.admin, "confirm_report", {
    record_id: recordId,
    person_id: family.paatiId,
    document_date: daysAgo(10),
    lab_name: "City Lab",
    results: JSON.stringify(results),
    ...others,
  });

  return recordId;
}

async function findDoctorId(login: Login) {
  const { rows } = await runAs(database, login, "select id from doctors");

  return String(rows[0].id);
}

async function readMedicines(login: Login) {
  const { rows } = await runAs(
    database,
    login,
    `select name, strength, is_on_latest, doctor_name,
            coalesce(ends_on < '2026-12-26', false) as has_ended
     from newest_medicines order by name, strength`,
  );

  return rows;
}

describe("a paper nobody has checked", () => {
  it("is seen only by the person who added it", async () => {
    const family = await createFamily();
    await addPaper(family.member, family.paatiId);
    const read = async (login: Login) =>
      (await runAs(database, login, "select id from records")).rows.length;

    expect(await read(family.member)).toBe(1);
    expect(await read(family.admin)).toBe(0);
    expect(await read((await createFamily()).admin)).toBe(0);
    await expect(read(null)).rejects.toThrow("permission denied");
  });

  it("can be saved, read or removed only by the person who added it", async () => {
    const family = await createFamily();
    const recordId = await addPaper(family.member, family.paatiId);
    const others = [family.admin, (await createFamily()).admin];

    for (const login of others) {
      await expect(
        callAs(database, login, "start_reading_paper", { record_id: recordId, job_id: "job" }),
      ).rejects.toThrow("paper_not_found");
      await expect(
        callAs(database, login, "confirm_prescription", {
          record_id: recordId,
          person_id: family.paatiId,
          document_date: daysAgo(1),
          medicines: JSON.stringify([AMLODIPINE]),
        }),
      ).rejects.toThrow("paper_not_found");
      await expect(
        callAs(database, login, "remove_paper", { record_id: recordId }),
      ).rejects.toThrow("not_allowed");
    }
  });

  it("keeps the first draft when two checks finish together", async () => {
    const family = await createFamily();
    const recordId = await addPaper(family.admin, family.paatiId);
    const finish = (draft: string | null) =>
      callAs(database, family.admin, "finish_reading_paper", { record_id: recordId, draft });

    await finish(JSON.stringify({ page: "too early" }));
    await callAs(database, family.admin, "start_reading_paper", {
      record_id: recordId,
      job_id: "job",
    });
    await finish(JSON.stringify({ page: "first" }));
    await finish(null);
    const { rows } = await runAs(database, family.admin, "select status, draft from records");

    expect(rows).toEqual([{ status: "ready", draft: { page: "first" } }]);
  });

  it("can't be added for another family's person", async () => {
    const other = await createFamily();

    await expect(addPaper((await createFamily()).admin, other.paatiId)).rejects.toThrow(
      "person_not_found",
    );
  });

  it("is limited to 10 a day for a person, and 20 for a family", async () => {
    const family = await createFamily();
    const add = async (login: Login, count: number) => {
      for (let paper = 0; paper < count; paper += 1) {
        await addPaper(login, family.paatiId);
      }
    };
    await add(family.admin, 10);
    await expect(addPaper(family.admin, family.paatiId)).rejects.toThrow("limit_reached");
    await add(family.member, 10);
    await expect(addPaper(family.member, family.paatiId)).rejects.toThrow("limit_reached");
    expect(
      await addPaper((await createFamily()).admin, (await createFamily()).paatiId).catch(
        (error: Error) => error.message,
      ),
    ).toBe("person_not_found");
  });
});

describe("saving a prescription", () => {
  it("shares it with the family, and clears the draft", async () => {
    const family = await createFamily();
    await savePrescription(family, { new_doctor: DR_KUMAR });

    expect(await readMedicines(family.member)).toEqual([
      {
        name: "Amlodipine",
        strength: "5 mg",
        is_on_latest: true,
        has_ended: false,
        doctor_name: "Dr. Kumar",
      },
    ]);
    expect(await readMedicines((await createFamily()).admin)).toEqual([]);
  });

  it("saves nothing when one medicine is wrong", async () => {
    const family = await createFamily();
    const medicines = [AMLODIPINE, { ...ATORVASTATIN, times: ["sometimes"] }];

    await expect(savePrescription(family, { medicines, new_doctor: DR_KUMAR })).rejects.toThrow(
      "violates",
    );
    expect(await readMedicines(family.admin)).toEqual([]);
    expect((await runAs(database, family.admin, "select id from doctors")).rows).toEqual([]);
  });

  it("refuses a date in the future, a stranger, and another family's doctor", async () => {
    const family = await createFamily();
    const other = await createFamily();
    await savePrescription(other, { new_doctor: DR_KUMAR });

    await expect(savePrescription(family, { document_date: daysAgo(-2) })).rejects.toThrow(
      "invalid_date",
    );
    await expect(savePrescription(family, { person_id: other.paatiId })).rejects.toThrow(
      "person_not_found",
    );
    await expect(
      savePrescription(family, { doctor_id: await findDoctorId(other.admin) }),
    ).rejects.toThrow("invalid_request");
  });

  it("saves the full name once, and never changes it", async () => {
    const family = await createFamily();
    await savePrescription(family, { patient_name: "Akhila R" });
    await savePrescription(family, { patient_name: "Someone Else" });
    const { rows } = await runAs(
      database,
      family.admin,
      "select full_name from people where id = $1",
      [family.paatiId],
    );

    expect(rows).toEqual([{ full_name: "Akhila R" }]);
  });

  it("asks before saving the same doctor and date again", async () => {
    const family = await createFamily();
    await savePrescription(family, { new_doctor: DR_KUMAR });
    const doctor_id = await findDoctorId(family.admin);

    await expect(savePrescription(family, { doctor_id })).rejects.toThrow("already_saved");
    await expect(savePrescription(family, { doctor_id, allow_repeat: true })).resolves.toBeTruthy();
  });
});

describe("the newest medicines", () => {
  it("give both lines when one prescription lists a medicine twice", async () => {
    const family = await createFamily();
    const metformin = (strength: string, time: string) => ({
      name: "Metformin",
      strength,
      times: [time],
    });
    const older = [metformin("250 mg", "noon")];
    const newer = [metformin("1000 mg", "night"), metformin("500 mg", "morning")];
    await savePrescription(family, { medicines: older, new_doctor: DR_KUMAR });
    const doctorId = await findDoctorId(family.admin);
    await savePrescription(family, {
      medicines: newer,
      doctor_id: doctorId,
      document_date: daysAgo(2),
    });

    expect(await readMedicines(family.admin)).toMatchObject([
      { strength: "1000 mg", is_on_latest: true },
      { strength: "500 mg", is_on_latest: true },
    ]);
    expect(await readMedicines((await createFamily()).admin)).toEqual([]);
  });

  it("replace an old dose, and mark one that was left out", async () => {
    const family = await createFamily();
    await savePrescription(family, {
      new_doctor: DR_KUMAR,
      document_date: daysAgo(80),
      medicines: [
        { ...AMLODIPINE, name: "TAB AMLODIPINE 2.5MG", strength: "2.5 mg" },
        ATORVASTATIN,
      ],
    });
    const doctor_id = await findDoctorId(family.admin);
    await savePrescription(family, { doctor_id });

    expect(await readMedicines(family.admin)).toMatchObject([
      { name: "Amlodipine", strength: "5 mg", is_on_latest: true },
      { name: "Atorvastatin", is_on_latest: false },
    ]);
  });

  it("are not changed by an older paper added late", async () => {
    const family = await createFamily();
    await savePrescription(family, { new_doctor: DR_KUMAR });
    const doctor_id = await findDoctorId(family.admin);
    await savePrescription(family, {
      doctor_id,
      document_date: daysAgo(80),
      medicines: [{ ...AMLODIPINE, strength: "2.5 mg" }],
    });

    expect(await readMedicines(family.admin)).toMatchObject([
      { strength: "5 mg", is_on_latest: true },
    ]);
  });

  it("keep each doctor's list apart, and papers that name no doctor", async () => {
    const family = await createFamily();
    await savePrescription(family, { new_doctor: DR_KUMAR });
    await savePrescription(family, { medicines: [ATORVASTATIN] });
    await savePrescription(family, { medicines: [{ name: "Calcium", times: [] }] });

    expect((await readMedicines(family.admin)).map((medicine) => medicine.is_on_latest)).toEqual([
      true,
      true,
      true,
    ]);
  });

  it("keep a finished one, marked as ended", async () => {
    const family = await createFamily();
    await savePrescription(family, {
      medicines: [
        { ...AMLODIPINE, days: 5 },
        { ...ATORVASTATIN, days: 30 },
      ],
    });

    expect(await readMedicines(family.admin)).toMatchObject([
      { name: "Amlodipine", has_ended: true },
      { name: "Atorvastatin", has_ended: false },
    ]);
  });

  it.each([
    ["Tab. Amlodipine 5 mg", "amlodipine"],
    ["TAB AMLODIPINE 5MG", "amlodipine"],
    ["Cap. Omeprazole 20 mg", "omeprazole"],
    ["Telma", "telma"],
    ["Telma-H", "telma h"],
    ["Tabrecta", "tabrecta"],
    ["Vitamin B12", "vitamin b12"],
    ["Gelusil", "gelusil"],
    ["500 mg", "500 mg"],
  ])("compare %s as %s", async (name, key) => {
    const { rows } = await database.query("select private.get_medicine_key($1) as key", [name]);
    expect(rows).toEqual([{ key }]);
  });
});

describe("saving a lab report", () => {
  it("keeps values exactly as printed, even words", async () => {
    const family = await createFamily();
    await saveReport(family);
    const { rows } = await runAs(
      database,
      family.member,
      "select kind, label, value_written, unit from readings",
    );

    expect(rows).toEqual([
      { kind: "lab", label: "Urine protein", value_written: "Negative", unit: null },
    ]);
  });

  it("asks before saving the same lab and date again", async () => {
    const family = await createFamily();
    await saveReport(family);

    await expect(saveReport(family, { lab_name: "CITY LAB" })).rejects.toThrow("already_saved");
    await expect(saveReport(family, { lab_name: "Other Lab" })).resolves.toBeTruthy();
    await expect(saveReport(family, { allow_repeat: true })).resolves.toBeTruthy();
  });

  it("needs a kind for every result", async () => {
    await expect(
      saveReport(await createFamily(), {
        results: [{ kind: null, label: "Sugar", value_written: "132" }],
      }),
    ).rejects.toThrow("violates");
  });
});

describe("removing a saved paper", () => {
  it("is for the admin only, and takes its facts with it", async () => {
    const family = await createFamily();
    const prescriptionId = await savePrescription(family);
    const reportId = await saveReport(family);

    await expect(
      callAs(database, family.member, "remove_paper", { record_id: prescriptionId }),
    ).rejects.toThrow("not_allowed");
    await expect(
      callAs(database, (await createFamily()).admin, "remove_paper", { record_id: prescriptionId }),
    ).rejects.toThrow("not_allowed");

    await callAs(database, family.admin, "remove_paper", { record_id: prescriptionId });
    await callAs(database, family.admin, "remove_paper", { record_id: reportId });

    expect(await readMedicines(family.admin)).toEqual([]);
    for (const table of ["records", "medicines", "readings"]) {
      expect((await runAs(database, family.admin, `select id from ${table}`)).rows).toEqual([]);
    }
  });
});

describe("the photos", () => {
  const addFile = (login: Login, path: string) =>
    runAs(database, login, "insert into storage.objects (bucket_id, name) values ('papers', $1)", [
      path,
    ]);
  const countFiles = async (login: Login, path: string) =>
    (await runAs(database, login, "select id from storage.objects where name = $1", [path])).rows
      .length;
  const removeFile = async (login: Login, path: string) =>
    (await runAs(database, login, "delete from storage.objects where name = $1", [path]))
      .changedRows;

  it("can be added only by the uploader, only for their own paper", async () => {
    const family = await createFamily();
    const path = `${family.familyId}/${await addPaper(family.member, family.paatiId)}`;

    for (const login of [family.admin, (await createFamily()).admin, null]) {
      await expect(addFile(login, path)).rejects.toThrow("row-level security");
    }
    await expect(addFile(family.member, `${family.familyId}/anything`)).rejects.toThrow(
      "row-level security",
    );
    await addFile(family.member, path);
    expect(await countFiles(family.member, path)).toBe(1);
    expect(await countFiles(family.admin, path)).toBe(0);
    expect(await removeFile(family.admin, path)).toBe(0);
    expect(await removeFile(family.member, path)).toBe(1);
  });

  it("are shared with the family once saved, and removed only by the admin", async () => {
    const family = await createFamily();
    const recordId = await addPaper(family.member, family.paatiId);
    const path = `${family.familyId}/${recordId}`;
    await addFile(family.member, path);
    await callAs(database, family.member, "confirm_prescription", {
      record_id: recordId,
      person_id: family.paatiId,
      document_date: daysAgo(1),
      medicines: JSON.stringify([AMLODIPINE]),
    });

    expect(await countFiles(family.admin, path)).toBe(1);
    expect(await countFiles((await createFamily()).admin, path)).toBe(0);
    expect(await removeFile(family.member, path)).toBe(0);
    expect(await removeFile(family.admin, path)).toBe(1);
  });
});
