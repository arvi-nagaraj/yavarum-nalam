// Sends one made-up reminder to one Telegram user, then waits for a button tap.
// Run: node --env-file=.env.local tests/telegram/send-test-message.ts <username>
// Every Telegram address holds the token, so never print an address or a caught error.

// Makes this file a module, so it can use await at the top level.
export {};

const WAIT_FOR_TAP_MILLISECONDS = 60_000;
const LONGEST_POLL_SECONDS = 25;
const REQUEST_TIMEOUT_MILLISECONDS = 35_000;
const UPDATE_KINDS = ["message", "callback_query"];

type Chat = { id: number; type: string; username?: string };
type Message = { message_id: number; chat: Chat };
type ButtonTap = { id: string; data?: string; message?: Message };
type Update = { update_id: number; message?: Message; callback_query?: ButtonTap };
type TelegramReply<Result> =
  { ok: true; result: Result } | { ok: false; error_code: number; description: string };

/** An error whose message is safe to print. */
class SafeError extends Error {}

async function callTelegram<Result>(method: string, body: object = {}): Promise<Result> {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    throw new SafeError("TELEGRAM_BOT_TOKEN is missing from .env.local.");
  }

  let reply: TelegramReply<Result>;

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS),
    });

    reply = (await response.json()) as TelegramReply<Result>;
  } catch {
    throw new SafeError(`${method}: no usable reply from Telegram. It was not tried again.`);
  }

  if (reply.ok) {
    return reply.result;
  }

  if (method === "getUpdates" && reply.error_code === 409) {
    throw new SafeError(
      `getUpdates failed: 409 ${reply.description}\n` +
        "Either this bot has a webhook, or another program is already reading its messages. " +
        "Nothing was changed.",
    );
  }

  throw new SafeError(`${method} failed: ${reply.error_code} ${reply.description}`);
}

function findNewestChat(updates: Update[], username: string): Chat | undefined {
  return updates
    .map((update) => update.message?.chat ?? update.callback_query?.message?.chat)
    .findLast(
      (chat) => chat?.type === "private" && chat.username?.toLowerCase() === username.toLowerCase(),
    );
}

async function waitForTap(
  sentMessage: Message,
  firstUpdateId: number,
): Promise<ButtonTap | undefined> {
  const deadline = Date.now() + WAIT_FOR_TAP_MILLISECONDS;
  let nextUpdateId = firstUpdateId;

  while (Date.now() < deadline) {
    const secondsLeft = Math.ceil((deadline - Date.now()) / 1000);
    const updates = await callTelegram<Update[]>("getUpdates", {
      offset: nextUpdateId,
      timeout: Math.min(secondsLeft, LONGEST_POLL_SECONDS),
      allowed_updates: UPDATE_KINDS,
    });

    // Match the message too, so a tap on an older reminder is not counted.
    const tap = updates
      .map((update) => update.callback_query)
      .find(
        (buttonTap) =>
          buttonTap?.message?.chat.id === sentMessage.chat.id &&
          buttonTap.message.message_id === sentMessage.message_id,
      );

    if (tap) {
      return tap;
    }

    nextUpdateId = Math.max(nextUpdateId, ...updates.map((update) => update.update_id + 1));
  }

  return undefined;
}

async function runTest(username: string): Promise<void> {
  const bot = await callTelegram<{ username: string }>("getMe");
  console.log(`Bot: @${bot.username}`);

  const updates = await callTelegram<Update[]>("getUpdates", { allowed_updates: UPDATE_KINDS });
  const chat = findNewestChat(updates, username);

  if (!chat) {
    throw new SafeError(`Open the bot as ${username}, tap Start, send hi, then run this again.`);
  }

  const sentMessage = await callTelegram<Message>("sendMessage", {
    chat_id: chat.id,
    text: "Five days since you heard Paati's voice. Her knee was hurting.",
    reply_markup: {
      inline_keyboard: [
        [{ text: "I called her", callback_data: "called" }],
        [{ text: "Remind me tomorrow", callback_data: "tomorrow" }],
      ],
    },
  });
  console.log(`Sent. Message ID: ${sentMessage.message_id}`);
  console.log("Waiting up to 60 seconds for a button tap.");

  const nextUpdateId = Math.max(...updates.map((update) => update.update_id)) + 1;
  const tap = await waitForTap(sentMessage, nextUpdateId);

  if (!tap) {
    console.log("No button was tapped in 60 seconds.");
    return;
  }

  await callTelegram("answerCallbackQuery", { callback_query_id: tap.id });
  await callTelegram("editMessageReplyMarkup", {
    chat_id: chat.id,
    message_id: sentMessage.message_id,
    reply_markup: { inline_keyboard: [] },
  });
  await callTelegram("sendMessage", { chat_id: chat.id, text: "Thank you. How is she?" });
  console.log(`Tapped: ${tap.data}. Buttons removed and the reply sent.`);
}

const username = process.argv[2]?.replace(/^@/, "");

try {
  if (!username) {
    throw new SafeError("Give the Telegram username to send to.");
  }

  await runTest(username);
} catch (error) {
  console.error(error instanceof SafeError ? error.message : "The test stopped unexpectedly.");
  process.exitCode = 1;
}
