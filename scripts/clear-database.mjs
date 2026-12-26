// Empties your own family on the live database, after you type "clear".
// npm run db:clear                  papers, photos, doctors, medicines, results and AI counts
// npm run db:clear -- --everyone    the family and its people too. Google logins stay.

import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { findFamily, queryDatabase, runSupabase } from "./query-database.mjs";

const SAVED_FAMILY_FILE = "test-family.local.json";

const { values: options } = parseArgs({
  options: { family: { type: "string" }, everyone: { type: "boolean", default: false } },
});

try {
  await clearDatabase();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

async function clearDatabase() {
  const family = findFamily(options.family);

  if (!family) {
    console.log("There is no family, so there is nothing to clear.");
    return;
  }

  const names = family.people.map(({ name }) => name).join(", ");
  console.log(`${family.name}: ${names}. ${family.papers} papers.`);
  console.log(
    options.everyone
      ? "This deletes the whole family from the live database: people, invites and papers."
      : "This deletes their papers and everything read from them. The people stay.",
  );

  if (!(await isSure())) {
    console.log("Nothing was deleted.");
    return;
  }

  deletePhotos(family.id);

  if (options.everyone) {
    const { name, people } = family;
    writeFileSync(SAVED_FAMILY_FILE, JSON.stringify({ name, people }, null, 2), { mode: 0o600 });
    queryDatabase(`delete from public.families where id = '${family.id}'`);
    console.log("Deleted. npm run db:fill brings the same people back, with new papers.");
    return;
  }

  // A deleted record takes its medicines and results with it. Doctors must go after records.
  queryDatabase(`do $clear$ begin
    delete from public.records where family_id = '${family.id}';
    delete from public.doctors where family_id = '${family.id}';
    delete from public.ai_runs where family_id = '${family.id}';
  end $clear$;`);
  console.log("Cleared. npm run db:fill adds the made-up papers again.");
}

async function isSure() {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await terminal.question('Type "clear" to go on: ');
  terminal.close();
  return answer.trim() === "clear";
}

/** Supabase doesn't allow deleting photos with SQL, because the files themselves would stay. */
function deletePhotos(familyId) {
  const photos = queryDatabase(
    `select name from storage.objects where bucket_id = 'papers' and name like '${familyId}/%'`,
    { isReadOnly: true },
  );

  if (photos.length > 0) {
    const addresses = photos.map(({ name }) => `ss:///papers/${name}`);
    runSupabase(["storage", "rm", ...addresses, "--remote", "--experimental", "--yes"]);
  }
}
