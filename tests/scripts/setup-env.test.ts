import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseEnv } from "node:util";
import { afterEach, beforeEach, expect, test } from "vitest";

const SCRIPT = resolve("scripts/setup-env.mjs");
const EXAMPLE = resolve(".env.example");
const RANDOM_VALUE = /^[A-Za-z0-9_-]{43}$/;
let folder: string;
let localFile: string;

// Every test works in its own folder, so the real .env.local is never touched.
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "setup-env-"));
  localFile = join(folder, ".env.local");
  writeFileSync(join(folder, ".env.example"), readFileSync(EXAMPLE));
});

afterEach(() => rmSync(folder, { recursive: true }));

function runScript() {
  const { status, stdout, stderr } = spawnSync(process.execPath, [SCRIPT], {
    cwd: folder,
    encoding: "utf8",
  });
  const text = readFileSync(localFile, "utf8");

  return { status, output: stdout + stderr, text, settings: parseEnv(text) };
}

test("makes a new file that only its owner can read", () => {
  const { status, output, settings } = runScript();

  expect(status).toBe(0);
  expect(statSync(localFile).mode & 0o777).toBe(0o600);
  expect(settings.CRON_SECRET).toMatch(RANDOM_VALUE);
  expect(settings.TELEGRAM_WEBHOOK_SECRET).toMatch(RANDOM_VALUE);
  expect(settings.CRON_SECRET).not.toBe(settings.TELEGRAM_WEBHOOK_SECRET);
  expect(output).toContain("CRON_SECRET: filled");
  expect(output).toContain("SARVAM_API_KEY: empty");
});

test("keeps every saved line, and never prints a value", () => {
  const saved = [
    "# my note",
    'SARVAM_API_KEY="made up # key"',
    "export CRON_SECRET=made-up-cron",
    "OTHER_SETTING=made-up-other",
    "TELEGRAM_BOT_TOKEN = made-up-token",
  ].join("\r\n");
  writeFileSync(localFile, saved, { mode: 0o644 });
  const { output, text, settings } = runScript();

  expect(text.startsWith(saved)).toBe(true);
  expect(settings.CRON_SECRET).toBe("made-up-cron");
  expect(statSync(localFile).mode & 0o777).toBe(0o600);

  for (const value of Object.values(settings).filter(Boolean)) {
    expect(output).not.toContain(value);
  }
});

test("fills an empty line in place, and keeps its comment", () => {
  writeFileSync(localFile, 'CRON_SECRET="" # for the timer\nTELEGRAM_WEBHOOK_SECRET=\nLAST=1\n');
  const { text, settings } = runScript();

  expect(text).toMatch(
    /^CRON_SECRET=[\w-]{43} # for the timer\nTELEGRAM_WEBHOOK_SECRET=[\w-]{43}\nLAST=1\n/,
  );
  expect(settings.CRON_SECRET).toMatch(RANDOM_VALUE);
});

test("changes nothing the second time", () => {
  const first = runScript().text;

  expect(runScript().text).toBe(first);
});

test("warns about a secret key in a public setting, without showing it", () => {
  writeFileSync(localFile, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='sb_secret_made_up'\n");
  const { output } = runScript();

  expect(output).toContain("WARNING: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  expect(output).not.toContain("sb_secret_");
});
