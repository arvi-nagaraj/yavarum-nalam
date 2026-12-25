// Keeps each raw Sarvam reply, so running a test again costs nothing. --fresh pays for a new one.

import { mkdir, readFile, writeFile } from "node:fs/promises";

const OUTPUT_FOLDER = "tests/ai/output";

type SavedReply = { savedAt: string; tookMilliseconds: number; reply: unknown };

export async function getSavedOrNewReply(name: string, askSarvam: () => Promise<unknown>) {
  const path = `${OUTPUT_FOLDER}/${name}.json`;
  const saved = process.argv.includes("--fresh") ? null : await readSaved(path);

  if (saved) {
    console.info(`${name}: using the reply saved at ${saved.savedAt}`);
    return saved;
  }

  const startedAt = Date.now();
  const reply = await askSarvam();
  const fresh: SavedReply = {
    savedAt: new Date().toISOString(),
    tookMilliseconds: Date.now() - startedAt,
    reply,
  };

  await mkdir(OUTPUT_FOLDER, { recursive: true });
  await writeFile(path, JSON.stringify(fresh, null, 2));

  return fresh;
}

async function readSaved(path: string): Promise<SavedReply | null> {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch {
    return null;
  }
}
