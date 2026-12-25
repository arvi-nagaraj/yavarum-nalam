// Saves the voice notes one person sent our bot, named in the order they were sent.
// Run: node --env-file=.env.local tests/telegram/save-voice-notes.ts <username> <name> [<name>...]
// Every Telegram address holds the token, so never print an address or a caught error.

import { mkdir, writeFile } from "node:fs/promises";

const VOICE_FOLDER = "tests/data/voice";
const REQUEST_TIMEOUT_MILLISECONDS = 30_000;

type VoiceNote = { file_id: string; duration: number; mime_type?: string };
type Message = {
  message_id: number;
  chat: { type: string; username?: string };
  voice?: VoiceNote;
};
type Update = { message?: Message };

/** An error whose message is safe to print. */
class SafeError extends Error {}

async function requestTelegram(path: string, body?: object): Promise<Response> {
  try {
    return await fetch(`https://api.telegram.org/${path}`, {
      method: body ? "POST" : "GET",
      headers: { "content-type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
    });
  } catch {
    throw new SafeError("No reply from Telegram.");
  }
}

async function callTelegram<Result>(
  token: string,
  method: string,
  body: object = {},
): Promise<Result> {
  const response = await requestTelegram(`bot${token}/${method}`, body);
  const reply = await response.json().catch(() => null);

  if (!reply?.ok) {
    throw new SafeError(`${method} failed: ${reply?.error_code} ${reply?.description}`);
  }

  return reply.result as Result;
}

async function saveVoiceNotes(username: string, names: string[]): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    throw new SafeError("TELEGRAM_BOT_TOKEN is missing from .env.local.");
  }

  // No offset, so Telegram keeps the notes and this can run again within a day.
  const updates = await callTelegram<Update[]>(token, "getUpdates");
  const notes = updates
    .map((update) => update.message)
    .filter((message) => message?.chat.type === "private")
    .filter((message) => message?.chat.username?.toLowerCase() === username.toLowerCase())
    .flatMap((message) => message?.voice ?? []);

  // The names depend on the order, so a missing or extra note would mislabel the rest.
  if (notes.length !== names.length) {
    throw new SafeError(`Found ${notes.length} voice notes, but ${names.length} names were given.`);
  }

  await mkdir(VOICE_FOLDER, { recursive: true });

  for (const [index, note] of notes.entries()) {
    const file = await callTelegram<{ file_path: string }>(token, "getFile", {
      file_id: note.file_id,
    });
    const download = await requestTelegram(`file/bot${token}/${file.file_path}`);

    if (!download.ok) {
      throw new SafeError(`Downloading ${names[index]} failed: ${download.status}`);
    }

    const sound = Buffer.from(await download.arrayBuffer());
    await writeFile(`${VOICE_FOLDER}/${names[index]}.ogg`, sound);
    console.log(`${names[index]}: ${note.duration} s, ${sound.length} bytes, ${note.mime_type}`);
  }
}

const [username, ...names] = process.argv.slice(2);

try {
  if (!username || names.length === 0 || names.some((name) => !/^[a-z0-9-]+$/.test(name))) {
    throw new SafeError("Give the Telegram username, then a name for each voice note.");
  }

  await saveVoiceNotes(username.replace(/^@/, ""), names);
} catch (error) {
  console.error(error instanceof SafeError ? error.message : "Stopped unexpectedly.");
  process.exitCode = 1;
}
