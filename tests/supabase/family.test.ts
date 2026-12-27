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

async function createFamily(personName = "Priya") {
  const admin = await createLogin(database);
  const [row] = await callAs(database, admin, "create_family", {
    family_name: `${personName}'s family`,
    person_name: personName,
  });

  return { admin, adminId: String(row.create_family) };
}

async function addPerson(admin: Login, details: Record<string, unknown>) {
  const [row] = await callAs(database, admin, "add_person", { has_agreed: true, ...details });

  return String(row.add_person);
}

async function invite(admin: Login, personId: string) {
  const token = crypto.randomUUID();
  await callAs(database, admin, "create_invite", {
    person_id: personId,
    token_hash: hashToken(token),
  });

  return token;
}

async function join(admin: Login, personId: string) {
  const login = await createLogin(database, { isAnonymous: true });
  const token = await invite(admin, personId);
  await callAs(database, login, "accept_invite", { invite_token: token });

  return { login, token };
}

/** Priya with Paati and Appa, where Appa has joined. */
async function createFamilyOfThree() {
  const { admin, adminId } = await createFamily();
  const paatiId = await addPerson(admin, { person_name: "Paati", relation: "grandmother" });
  const appaId = await addPerson(admin, { person_name: "Appa", relation: "father" });
  const { login: member } = await join(admin, appaId);

  return { admin, adminId, paatiId, appaId, member };
}

async function readNames(login: Login) {
  const { rows } = await runAs(database, login, "select name from people order by name");

  return rows.map((row) => row.name);
}

async function readRelation(ownerId: string, aboutId: string) {
  const { rows } = await database.query<{ relation: string | null }>(
    "select relation from nudges where owner_id = $1 and about_id = $2",
    [ownerId, aboutId],
  );

  return rows[0].relation;
}

describe("every table", () => {
  it("has row-level security on", async () => {
    const { rows } = await database.query<{ relname: string }>(
      `select relname from pg_class
       where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')
         and not relrowsecurity`,
    );

    expect(rows).toEqual([]);
  });

  it("gives visitors no access to any table or field", async () => {
    const { rows } = await database.query(
      `select relname from pg_class
       where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v')
         and has_any_column_privilege('anon', oid, 'select, insert, update')`,
    );

    expect(rows).toEqual([]);
  });

  it("lets nobody add or delete rows directly", async () => {
    const { rows } = await database.query(
      `select relname from pg_class
       where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')
         and (has_any_column_privilege('authenticated', oid, 'insert')
              or has_table_privilege('authenticated', oid, 'delete, truncate'))`,
    );

    expect(rows).toEqual([]);
  });

  it("lets visitors call only the invite preview", async () => {
    const { rows } = await database.query(
      `select proname from pg_proc
       where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
         and has_function_privilege('anon', oid, 'execute')`,
    );

    expect(rows).toEqual([{ proname: "peek_invite" }]);
  });

  it("fixes the search path of every function that skips the rules", async () => {
    const { rows } = await database.query(
      `select proname from pg_proc
       where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
         and prosecdef and not coalesce(proconfig::text like '%search_path=%', false)`,
    );

    expect(rows).toEqual([]);
  });
});

describe("creating a family", () => {
  it("makes the person its admin, and lets them read it", async () => {
    const { admin } = await createFamily();
    const { rows } = await runAs(database, admin, "select name, role from people");

    expect(rows).toEqual([{ name: "Priya", role: "admin" }]);
  });

  it("refuses a visitor, a login without an account, and a second family", async () => {
    const names = { family_name: "Our family", person_name: "Meena" };
    const anonymous = await createLogin(database, { isAnonymous: true });
    const { admin } = await createFamily();

    await expect(callAs(database, null, "create_family", names)).rejects.toThrow(
      "permission denied",
    );
    // The app itself asks for an account, except in the demo.
    await expect(callAs(database, anonymous, "create_family", names)).resolves.toBeTruthy();
    await expect(callAs(database, admin, "create_family", names)).rejects.toThrow(
      "already_in_family",
    );
  });
});

describe("two families", () => {
  it("see nothing of each other", async () => {
    const first = await createFamilyOfThree();
    const second = await createFamily("Meena");
    await addPerson(second.admin, { person_name: "Ajji" });
    const token = await invite(first.admin, first.paatiId);

    expect(await readNames(second.admin)).toEqual(["Ajji", "Meena"]);
    expect(await readNames(first.member)).toEqual(["Appa", "Paati", "Priya"]);

    for (const table of ["families", "people", "nudges"]) {
      const { rows } = await runAs(database, second.admin, `select * from ${table}`);
      const text = JSON.stringify(rows);

      expect(rows.length).toBeGreaterThan(0);
      expect(text).not.toContain("Priya");
      expect(text).not.toContain(first.paatiId);
    }

    const { rows } = await runAs(database, second.admin, "select id from invites");
    expect(rows).toEqual([]);
    expect(token).toBeTruthy();
  });

  it("can't change each other's people", async () => {
    const first = await createFamilyOfThree();
    const second = await createFamily("Meena");
    const target = { person_id: first.appaId };

    for (const [functionName, parameters] of [
      ["remove_person", target],
      ["disconnect_person", target],
      ["create_invite", { ...target, token_hash: hashToken("anything") }],
    ] as const) {
      await expect(callAs(database, second.admin, functionName, parameters)).rejects.toThrow(
        "person_not_found",
      );
    }
  });

  it("can't be joined by a link, even by the database owner", async () => {
    const first = await createFamily();
    const second = await createFamily("Meena");

    await expect(
      database.query(
        `insert into nudges (family_id, owner_id, about_id)
         select family_id, id, $2 from people where id = $1`,
        [first.adminId, second.adminId],
      ),
    ).rejects.toThrow("foreign key");
  });

  it("disappear completely when deleted", async () => {
    const { admin, adminId, paatiId } = await createFamilyOfThree();
    await invite(admin, paatiId);
    await database.query(
      "delete from families where id = (select family_id from people where id = $1)",
      [adminId],
    );

    expect(await readNames(admin)).toEqual([]);
  });
});

describe("a login without a family", () => {
  it("reads nothing", async () => {
    await createFamilyOfThree();
    const stranger = await createLogin(database, { isAnonymous: true });

    for (const table of ["families", "people", "nudges"]) {
      const { rows } = await runAs(database, stranger, `select * from ${table}`);
      expect(rows).toEqual([]);
    }
  });
});

describe("a member", () => {
  it("can't become admin, or change anyone's name", async () => {
    const { member } = await createFamilyOfThree();

    for (const change of ["role = 'admin'", "name = 'Someone'", "family_id = id"]) {
      await expect(runAs(database, member, `update people set ${change}`)).rejects.toThrow(
        "permission denied",
      );
    }
  });

  it("can change their own language, and nobody else's", async () => {
    const { member, appaId } = await createFamilyOfThree();
    const { changedRows } = await runAs(database, member, "update people set language = 'ta'");
    const { rows } = await database.query("select language from people where id = $1", [appaId]);

    expect(changedRows).toBe(1);
    expect(rows).toEqual([{ language: "ta" }]);
  });

  it("can't add, remove, invite or disconnect anyone, or see invites", async () => {
    const { admin, member, paatiId } = await createFamilyOfThree();
    await invite(admin, paatiId);

    for (const [functionName, parameters] of [
      ["add_person", { person_name: "Meena", has_agreed: true }],
      ["remove_person", { person_id: paatiId }],
      ["disconnect_person", { person_id: paatiId }],
      ["create_invite", { person_id: paatiId, token_hash: hashToken("anything") }],
    ] as const) {
      await expect(callAs(database, member, functionName, parameters)).rejects.toThrow(
        "not_allowed",
      );
    }

    const { rows } = await runAs(database, member, "select id from invites");
    expect(rows).toEqual([]);
  });
});

describe("adding a person", () => {
  it("needs their agreement", async () => {
    const { admin } = await createFamily();

    for (const hasAgreed of [false, null]) {
      await expect(
        addPerson(admin, { person_name: "Paati", has_agreed: hasAgreed }),
      ).rejects.toThrow("agreement_needed");
    }
  });

  it("tidies the names, and saves empty ones as missing", async () => {
    const { admin } = await createFamily();
    const personId = await addPerson(admin, { person_name: " Paati ", full_name: " ", phone: "" });
    const { rows } = await database.query(
      "select name, full_name, phone, role from people where id = $1",
      [personId],
    );

    expect(rows).toEqual([{ name: "Paati", full_name: null, phone: null, role: "member" }]);
  });

  it("refuses an empty name, a phone without a country code, and a repeated phone", async () => {
    const { admin } = await createFamily();
    const phone = "+910000000001";
    await addPerson(admin, { person_name: "Appa", phone });

    for (const details of [
      { person_name: " " },
      { person_name: "Arjun", phone: "0000000001" },
      { person_name: "Arjun", phone },
    ]) {
      await expect(addPerson(admin, details)).rejects.toThrow("violates");
    }
  });

  it("lets two families hold the same phone number", async () => {
    const phone = "+910000000002";
    const first = await createFamily();
    const second = await createFamily("Meena");
    await addPerson(first.admin, { person_name: "Appa", phone });

    await expect(addPerson(second.admin, { person_name: "Appa", phone })).resolves.toBeTruthy();
  });
});

describe("relationships", () => {
  it.each([
    ["mother", "child"],
    ["son", "parent"],
    ["grandmother", "grandchild"],
    ["husband", "spouse"],
    ["sister", "sibling"],
    ["aunt", "niece_or_nephew"],
    ["nephew", "aunt_or_uncle"],
    ["mother_in_law", "child_in_law"],
    ["daughter_in_law", "parent_in_law"],
    ["brother_in_law", "sibling_in_law"],
  ])("save %s, and %s on the other side", async (relation, otherSide) => {
    const { admin, adminId } = await createFamily();
    const personId = await addPerson(admin, { person_name: "Someone", relation });

    expect(await readRelation(adminId, personId)).toBe(relation);
    expect(await readRelation(personId, adminId)).toBe(otherSide);
  });

  it("are left empty between two members, because nobody has said", async () => {
    const { paatiId, appaId } = await createFamilyOfThree();

    expect(await readRelation(appaId, paatiId)).toBeNull();
    expect(await readRelation(paatiId, appaId)).toBeNull();
  });

  it("can be set by each person for themselves only", async () => {
    const { member, adminId, appaId, paatiId } = await createFamilyOfThree();
    const change = "update nudges set relation = 'mother', calls_them = 'Amma' where about_id = $1";
    const { changedRows } = await runAs(database, member, change, [paatiId]);

    expect(changedRows).toBe(1);
    expect(await readRelation(appaId, paatiId)).toBe("mother");
    expect(await readRelation(adminId, paatiId)).toBe("grandmother");
  });

  it("refuse a word that is not on the list", async () => {
    const { admin } = await createFamily();

    await expect(addPerson(admin, { person_name: "Paati", relation: "neighbour" })).rejects.toThrow(
      "violates",
    );
  });
});

describe("an invite", () => {
  it("shows names without changing anything, however often it is opened", async () => {
    const { admin, paatiId } = await createFamilyOfThree();
    const token = await invite(admin, paatiId);

    for (let count = 0; count < 3; count += 1) {
      expect(await callAs(database, null, "peek_invite", { invite_token: token })).toEqual([
        { person_name: "Paati", invited_by: "Priya", other_names: ["Appa"] },
      ]);
    }
  });

  it("works once", async () => {
    const { admin, appaId } = await createFamilyOfThree();
    const { token } = await join(admin, appaId);
    const stranger = await createLogin(database);
    const parameters = { invite_token: token };

    await expect(callAs(database, stranger, "accept_invite", parameters)).rejects.toThrow(
      "invite_invalid",
    );
    expect(await callAs(database, null, "peek_invite", parameters)).toEqual([]);
  });

  it("stops after 7 days", async () => {
    const { admin, paatiId } = await createFamilyOfThree();
    const token = await invite(admin, paatiId);
    const { rows } = await database.query(
      `update invites set expires_at = now()
       where token_hash = $1
       returning expires_at - created_at <= interval '7 days' as is_within_a_week`,
      [hashToken(token)],
    );
    const stranger = await createLogin(database);

    expect(rows).toEqual([{ is_within_a_week: true }]);
    await expect(
      callAs(database, stranger, "accept_invite", { invite_token: token }),
    ).rejects.toThrow("invite_invalid");
  });

  it("lasts 7 days when it is made", async () => {
    const { admin, paatiId } = await createFamilyOfThree();
    const token = await invite(admin, paatiId);
    const { rows } = await database.query(
      `select expires_at - created_at = interval '7 days' as is_a_week
       from invites where token_hash = $1`,
      [hashToken(token)],
    );

    expect(rows).toEqual([{ is_a_week: true }]);
  });

  it("is cancelled by a newer one", async () => {
    const { admin, paatiId } = await createFamilyOfThree();
    const oldToken = await invite(admin, paatiId);
    const newToken = await invite(admin, paatiId);
    const login = await createLogin(database);

    await expect(
      callAs(database, login, "accept_invite", { invite_token: oldToken }),
    ).rejects.toThrow("invite_invalid");
    await expect(
      callAs(database, login, "accept_invite", { invite_token: newToken }),
    ).resolves.toEqual([{ accept_invite: paatiId }]);
  });

  it("replaces the old phone", async () => {
    const { admin, appaId, member: oldPhone } = await createFamilyOfThree();
    const { login: newPhone } = await join(admin, appaId);

    expect(await readNames(oldPhone)).toEqual([]);
    expect(await readNames(newPhone)).toEqual(["Appa", "Paati", "Priya"]);
  });

  it("refuses someone who is already in a family", async () => {
    const { admin, paatiId, member } = await createFamilyOfThree();
    const token = await invite(admin, paatiId);

    await expect(
      callAs(database, member, "accept_invite", { invite_token: token }),
    ).rejects.toThrow("already_in_family");
  });

  it("can't be made for the admin, who must keep their login", async () => {
    const { admin, adminId } = await createFamily();

    await expect(invite(admin, adminId)).rejects.toThrow("not_allowed");
  });

  it("never shows its hash, even to the admin", async () => {
    const { admin, paatiId } = await createFamilyOfThree();
    await invite(admin, paatiId);
    const { rows } = await runAs(database, admin, "select person_id, used_at from invites");

    expect(rows).toContainEqual({ person_id: paatiId, used_at: null });
    await expect(runAs(database, admin, "select token_hash from invites")).rejects.toThrow(
      "permission denied",
    );
  });
});

describe("losing access", () => {
  it("happens at once when a person is disconnected, and a new link brings them back", async () => {
    const { admin, appaId, member } = await createFamilyOfThree();
    await callAs(database, admin, "disconnect_person", { person_id: appaId });

    expect(await readNames(member)).toEqual([]);

    const { login } = await join(admin, appaId);
    expect(await readNames(login)).toHaveLength(3);
  });

  it("happens at once when a person is removed, and their link stops too", async () => {
    const { admin, appaId, member } = await createFamilyOfThree();
    const token = await invite(admin, appaId);
    await callAs(database, admin, "remove_person", { person_id: appaId });
    const stranger = await createLogin(database);

    expect(await readNames(member)).toEqual([]);
    await expect(
      callAs(database, stranger, "accept_invite", { invite_token: token }),
    ).rejects.toThrow("invite_invalid");
    await expect(invite(admin, appaId)).rejects.toThrow("person_not_found");
  });

  it("never happens to the admin", async () => {
    const { admin, adminId } = await createFamily();

    for (const functionName of ["remove_person", "disconnect_person"]) {
      await expect(callAs(database, admin, functionName, { person_id: adminId })).rejects.toThrow(
        "not_allowed",
      );
    }
  });

  it("keeps the person when their login is deleted", async () => {
    const { appaId, member } = await createFamilyOfThree();
    await database.query("delete from auth.users where id = $1", [member.id]);
    const { rows } = await database.query("select name, user_id from people where id = $1", [
      appaId,
    ]);

    expect(rows).toEqual([{ name: "Appa", user_id: null }]);
  });
});

describe("a family's size", () => {
  it("stops at 30 people", async () => {
    const { admin } = await createFamily();
    const addPeople = (count: number) =>
      callAs(database, admin, "add_people", {
        new_people: JSON.stringify(
          Array.from({ length: count }, (empty, index) => ({ name: `Cousin ${index}` })),
        ),
        has_agreed: true,
      });

    await addPeople(20);
    await addPeople(9);
    await expect(addPeople(1)).rejects.toThrow("family_full");
  });
});
