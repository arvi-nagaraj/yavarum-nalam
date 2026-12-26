// Fills your own family with made-up papers, medicines and test results, so every screen has data.
// Run it with: npm run db:fill. It uses the names in the database, so no real name is in the code.

import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { drawPapers } from "./draw-paper.mjs";
import { findFamily, queryDatabase, runSupabase, toSqlJson } from "./query-database.mjs";

// Kept out of Git, because it describes one real family, even though the illnesses are made up.
const PAPERS_FILE = "family-papers.local.json";
const SAVED_FAMILY_FILE = "test-family.local.json";
// Outside the project, because these photos carry real names.
const PAPERS_TO_TRY_FOLDER = join(homedir(), "Desktop", "test-papers");
const ONE_DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

const { values: options } = parseArgs({ options: { family: { type: "string" } } });

try {
  await fillDatabase();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

async function fillDatabase() {
  if (!existsSync(PAPERS_FILE)) {
    throw new Error(`${PAPERS_FILE} is missing. It is kept only on the developer's computer.`);
  }

  const { saved, toTry } = JSON.parse(readFileSync(PAPERS_FILE, "utf8"));
  const family = findFamily(options.family) ?? createFamily();

  if (!family.admin_login) {
    throw new Error("Nobody signs in as this family's admin.");
  }

  if (family.papers > 0) {
    throw new Error("This family already has papers. Run npm run db:clear first.");
  }

  const papers = preparePapers(saved, family);
  const papersToTry = preparePapers(toTry, family);
  const photos = await drawPapers([...papers, ...papersToTry]);

  savePapers(papers, family);
  uploadPhotos(papers, photos, family.id);
  keepPapersToTry(papersToTry, photos.slice(papers.length));

  console.log(`Saved ${papers.length} papers in ${family.name}:`);
  papers.forEach((paper) => console.log(`  ${paper.date}  ${paper.patientName}: ${paper.title}`));
  console.log(`\n${papersToTry.length} more to add yourself are in ${PAPERS_TO_TRY_FOLDER}/.`);
}

/** After a full clear, brings back the same people for the one Google login there is. */
function createFamily() {
  if (!existsSync(SAVED_FAMILY_FILE)) {
    throw new Error("There is no family yet. Sign in to the app, add your people, then try again.");
  }

  const logins = queryDatabase("select id from auth.users where is_anonymous is not true", {
    isReadOnly: true,
  });

  if (logins.length !== 1) {
    throw new Error(
      `Found ${logins.length} Google logins, so start the family in the app instead.`,
    );
  }

  const { name, people } = JSON.parse(readFileSync(SAVED_FAMILY_FILE, "utf8"));
  const admin = people.find(({ relation }) => relation === "me");
  const others = people.filter((person) => person !== admin);

  queryDatabase(`do $fill$
  declare
    people jsonb := ${toSqlJson(others)};
    family jsonb := ${toSqlJson({ name, admin: admin.name })};
  begin
    ${signInAs(logins[0].id)}
    perform public.create_family(family ->> 'name', family ->> 'admin');
    if jsonb_array_length(people) > 0 then
      perform public.add_people(people, true);
    end if;
  end $fill$;`);

  return findFamily();
}

/** The functions check who is calling, so the script calls them as the family's admin. */
function signInAs(loginId) {
  return `perform set_config('request.jwt.claims', ${toSqlJson({ sub: loginId })}::text, true);`;
}

/** Dates count back from today, so "the days are over" looks the same whenever this runs. */
function preparePapers(papers, { people }) {
  return papers.flatMap(({ for: relation, daysAgo, ...paper }) => {
    const person = people.find((member) => member.relation === relation);
    const date = new Date(Date.now() - daysAgo * ONE_DAY_MILLISECONDS);

    if (!person) {
      console.log(`Skipped "${paper.title}": nobody here is "${relation}".`);
      return [];
    }

    return {
      ...paper,
      id: randomUUID(),
      personId: person.id,
      patientName: person.full_name ?? person.name,
      date: date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
    };
  });
}

/** Saves all of them or none, through the same functions the app uses. */
function savePapers(papers, family) {
  queryDatabase(`do $fill$
  declare
    paper jsonb;
    admin_id uuid;
    saved_doctor_id uuid;
    chosen_family_id uuid := '${family.id}';
  begin
    ${signInAs(family.admin_login)}
    select id into admin_id from public.people
    where family_id = chosen_family_id and role = 'admin';

    for paper in select value from jsonb_array_elements(${toSqlJson(papers)}) loop
      -- An older created_at keeps these out of today's limit on new papers.
      insert into public.records
        (id, family_id, person_id, uploaded_by, file_type, status, created_at)
      values ((paper ->> 'id')::uuid, chosen_family_id, (paper ->> 'personId')::uuid, admin_id,
              'image/jpeg', 'ready', (paper ->> 'date')::date);

      if paper ? 'results' then
        perform public.confirm_report(
          record_id => (paper ->> 'id')::uuid,
          person_id => (paper ->> 'personId')::uuid,
          document_date => (paper ->> 'date')::date,
          results => paper -> 'results',
          lab_name => paper ->> 'labName'
        );
      else
        select id into saved_doctor_id from public.doctors
        where family_id = chosen_family_id and name = paper -> 'doctor' ->> 'name';

        perform public.confirm_prescription(
          record_id => (paper ->> 'id')::uuid,
          person_id => (paper ->> 'personId')::uuid,
          document_date => (paper ->> 'date')::date,
          medicines => paper -> 'medicines',
          doctor_id => saved_doctor_id,
          new_doctor => paper -> 'doctor'
        );
      end if;
    end loop;
  end $fill$;`);
}

function uploadPhotos(papers, photos, familyId) {
  const folder = mkdtempSync(join(tmpdir(), "yavarum-nalam-"));

  try {
    papers.forEach(({ id }, index) => {
      const file = join(folder, `${id}.jpg`);
      writeFileSync(file, photos[index]);
      const address = `ss:///papers/${familyId}/${id}`;
      const copy = ["storage", "cp", file, address, "--content-type", "image/jpeg"];
      runSupabase([...copy, "--remote", "--experimental", "--yes"]);
    });
  } finally {
    rmSync(folder, { recursive: true });
  }
}

function keepPapersToTry(papers, photos) {
  mkdirSync(PAPERS_TO_TRY_FOLDER, { recursive: true });
  papers.forEach(({ fileName }, index) =>
    writeFileSync(join(PAPERS_TO_TRY_FOLDER, fileName), photos[index]),
  );
}
