// Remembers two things about "Get started" on this phone or laptop: that this person has asked a
// question, and that they closed the list. Neither is worth a column in the database.

import { cookies } from "next/headers";
import { isProduction } from "@/server/config";

const COOKIES = { asked: "start-asked", closed: "start-closed" };
const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

type StartChoice = keyof typeof COOKIES;

/** The person's ID is kept, so someone else who signs in here still sees their own list. */
export async function rememberChoice(choice: StartChoice, personId: string) {
  (await cookies()).set(COOKIES[choice], personId, {
    httpOnly: true,
    secure: isProduction(),
    sameSite: "lax",
    maxAge: ONE_YEAR_SECONDS,
  });
}

export async function forgetChoice(choice: StartChoice) {
  (await cookies()).delete(COOKIES[choice]);
}

export async function hasChoice(choice: StartChoice, personId: string) {
  return (await cookies()).get(COOKIES[choice])?.value === personId;
}
