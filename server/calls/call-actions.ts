"use server";
// Saving a call, its note, and who to be reminded about. The database checks who may do each.

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { addDays } from "@/server/calls/find-due-call";
import { callFunction } from "@/server/db/call-function";
import { requireFamily } from "@/server/family/get-family";
import { getToday } from "@/shared/format-date";
import { CALL_GAPS, LONGEST_NOTE_LETTERS } from "@/shared/schemas/call";

/** Each gives true when it could not be saved, or opens the next page. */
export async function recordCall(personId: string) {
  const callId = await runFunction("record_call", { about_id: personId });

  if (typeof callId !== "string") {
    return true;
  }

  redirect(`/calls/${callId}`);
}

export async function undoCall(callId: string) {
  if ((await runFunction("undo_call", { call_id: callId })) === FAILED) {
    return true;
  }

  redirect("/home");
}

export async function saveCallNote(callId: string, note: string, nextPage: string) {
  const text = z.string().trim().max(LONGEST_NOTE_LETTERS).safeParse(note);

  if (
    !text.success ||
    (await runFunction("save_call_note", { call_id: callId, note: text.data })) === FAILED
  ) {
    return true;
  }

  redirect(
    nextPage === "/notebook" || nextPage.startsWith("/people/") ? nextPage : "/home?note=saved",
  );
}

export async function remindTomorrow(personId: string) {
  return changeChoice(personId, { snoozed_until: addDays(getToday(), 1) });
}

export async function changeCallGap(personId: string, everyDays: number | null) {
  const gap = z
    .union(CALL_GAPS.map((days) => z.literal(days)))
    .nullable()
    .safeParse(everyDays);
  return gap.success ? changeChoice(personId, { every_days: gap.data }) : true;
}

export async function pauseReminders(isPaused: boolean) {
  const { me } = await requireFamily();
  const { error } = await (
    await createServerSupabase()
  )
    .from("people")
    .update({ reminders_paused: isPaused })
    .eq("id", me.id);

  return finish("people", error);
}

/** The access rules leave only the signed-in person's own row to change. */
async function changeChoice(personId: string, changes: Record<string, string | number | null>) {
  const { error } = await (
    await createServerSupabase()
  )
    .from("nudges")
    .update(changes)
    .eq("about_id", personId);

  return finish("nudges", error);
}

function finish(table: string, error: { code: string } | null) {
  if (error) {
    console.warn(`database ${table} failed: ${error.code}`);
    return true;
  }

  refresh();
  return false;
}

const FAILED = Symbol("failed");

async function runFunction(name: string, parameters: Record<string, unknown>) {
  return callFunction(await createServerSupabase(), name, parameters).catch(() => FAILED);
}
