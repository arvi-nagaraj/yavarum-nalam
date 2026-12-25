// Fails if the value of a secret setting appears in the files sent to the browser.
// Run it with: npm run check:secrets. It names the setting, and never prints its value.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const SCRIPT_FOLDER = ".next/static";
// Ready-made pages are sent to the browser too. The rest of this folder stays on the server.
const PAGE_FOLDER = ".next/server/app";
const PAGE_ENDINGS = [".html", ".rsc"];
// Shorter values, such as "real", are not secrets and would match ordinary code.
const SHORTEST_SECRET = 8;

const secretNames = readFileSync(".env.example", "utf8")
  .split("\n")
  .map((line) => line.match(/^([A-Z_]+)=/)?.[1])
  .filter((name) => name && !name.startsWith("NEXT_PUBLIC_"));
const checkedNames = secretNames.filter((name) => hasSecret(name));
const skippedNames = secretNames.filter((name) => !hasSecret(name));

const filePaths = [
  ...listFiles(SCRIPT_FOLDER),
  ...listFiles(PAGE_FOLDER).filter((filePath) => PAGE_ENDINGS.includes(extname(filePath))),
];

const leakedNames = checkedNames.filter((name) =>
  filePaths.some((filePath) => readFileSync(filePath, "utf8").includes(process.env[name])),
);

if (checkedNames.length === 0) {
  console.error("No secrets are set, so nothing was checked. Add them to .env.local first.");
  process.exitCode = 1;
} else if (leakedNames.length > 0) {
  console.error(`Found in browser files: ${leakedNames.join(", ")}. Replace these keys now.`);
  process.exitCode = 1;
} else {
  console.log(
    `Checked ${checkedNames.length} secrets in ${filePaths.length} browser files. None found.`,
  );
}

if (skippedNames.length > 0) {
  console.warn(`Not checked, because they are empty or short: ${skippedNames.join(", ")}`);
}

function hasSecret(name) {
  return (process.env[name] ?? "").length >= SHORTEST_SECRET;
}

function listFiles(folder) {
  return readdirSync(folder, { recursive: true })
    .map((name) => join(folder, name))
    .filter((filePath) => statSync(filePath).isFile());
}
