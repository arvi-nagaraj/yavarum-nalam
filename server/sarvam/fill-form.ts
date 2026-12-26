// Gets a checked form from Sarvam. Every feature that understands speech or typing uses this:
// it brings its own instructions and its own form.

import { z } from "zod";

/** Asks again once, saying what was wrong. Gives null when the second reply is no better. */
export async function fillForm<Form>(
  request: (problem?: string) => Promise<string>,
  parse: (reply: string) => z.ZodSafeParseResult<Form>,
) {
  const firstReply = parse(await request());

  if (firstReply.success) {
    return firstReply.data;
  }

  const secondReply = parse(await request(z.prettifyError(firstReply.error)));

  if (!secondReply.success) {
    console.warn("sarvam form was not valid twice");
  }

  return secondReply.data ?? null;
}

export function parseReply<Form>(schema: z.ZodType<Form>, reply: string) {
  try {
    return schema.safeParse(JSON.parse(reply));
  } catch {
    return schema.safeParse(null);
  }
}

/** Sarvam sometimes writes the word "null" instead of leaving a field empty. */
export function emptyNullWord(value: string | null) {
  return value?.trim().toLowerCase() === "null" ? null : value;
}
