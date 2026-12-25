// Prepares .env.local: adds missing names and fills the values we can make ourselves.
// Run it with: npm run setup:env. It prints names only, never a value or anything about one.

import { randomBytes } from "node:crypto";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";

const EXAMPLE_FILE = ".env.example";
const LOCAL_FILE = ".env.local";
const OWNER_ONLY = 0o600;
const SECRET_BYTES = 32;

// The address is public: the browser needs it.
const READY_VALUES = {
  NEXT_PUBLIC_SUPABASE_URL: () => "https://hladbkysdasqmhwixudh.supabase.co",
  CRON_SECRET: makeSecret,
  TELEGRAM_WEBHOOK_SECRET: makeSecret,
};

const exampleNames = Object.keys(parseEnv(readFileSync(EXAMPLE_FILE, "utf8")));
const savedText = existsSync(LOCAL_FILE) ? readFileSync(LOCAL_FILE, "utf8") : "";
const newText = fillEmptyNames(addMissingNames(savedText));

if (existsSync(LOCAL_FILE)) {
  // Before writing, so a new secret is never in a file others can read.
  chmodSync(LOCAL_FILE, OWNER_ONLY);
}

if (newText !== savedText || !existsSync(LOCAL_FILE)) {
  writeFileSync(LOCAL_FILE, newText, { mode: OWNER_ONLY });
}

printSettingNames(parseEnv(newText));

function addMissingNames(text) {
  const savedNames = Object.keys(parseEnv(text));
  const missingNames = exampleNames.filter((name) => !savedNames.includes(name));

  if (missingNames.length === 0) {
    return text;
  }

  const lineBreak = text === "" || text.endsWith("\n") ? "" : "\n";
  return `${text}${lineBreak}${missingNames.map((name) => `${name}=\n`).join("")}`;
}

function fillEmptyNames(text) {
  let filledText = text;

  for (const [name, makeValue] of Object.entries(READY_VALUES)) {
    if (isEmpty(parseEnv(filledText)[name])) {
      // Only a line with nothing after "=" matches, apart from empty quotes or a comment.
      const emptyLine = new RegExp(
        `^([ \\t]*(?:export[ \\t]+)?${name}[ \\t]*=)[ \\t]*(?:""|'')?([ \\t]*(?:#.*)?)$`,
        "gm",
      );
      const value = makeValue();
      filledText = filledText.replace(emptyLine, (line, start, end) => `${start}${value}${end}`);
    }
  }

  return filledText;
}

function printSettingNames(settings) {
  for (const name of exampleNames) {
    console.log(`${name}: ${isEmpty(settings[name]) ? "empty" : "filled"}`);
  }

  for (const [name, value] of Object.entries(settings)) {
    if (name.startsWith("NEXT_PUBLIC_") && value.trim().startsWith("sb_secret_")) {
      console.warn(
        `WARNING: ${name} holds a Supabase secret key, and the browser can read this setting. ` +
          "Move the key to SUPABASE_SECRET_KEY. If the app was ever deployed with it, replace it.",
      );
    }
  }
}

function isEmpty(value) {
  return (value ?? "").trim() === "";
}

function makeSecret() {
  return randomBytes(SECRET_BYTES).toString("base64url");
}
