// Reads the calls and reminder choices. The database's own rules decide which rows come back.

import { cache } from "react";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { ApiError } from "@/server/api-error";
import { findDueCall } from "@/server/calls/find-due-call";
import { getToday } from "@/shared/format-date";
import type { Family } from "@/server/family/get-family";

const callsSchema = z.array(
  z.object({
    id: z.string(),
    caller_id: z.string(),
    about_id: z.string(),
    called_on: z.string(),
    note: z.string().nullable(),
  }),
);
const choicesSchema = z.array(
  z.object({
    about_id: z.string(),
    every_days: z.number().nullable(),
    snoozed_until: z.string().nullable(),
    reminder: z.string().nullable(),
    reminder_made_from: z.string().nullable(),
  }),
);
const peopleSchema = z.array(
  z.object({ id: z.string(), phone: z.string().nullable(), reminders_paused: z.boolean() }),
);

export type Call = z.infer<typeof callsSchema>[number];

/** Every call about one person, or in the whole family, newest first. */
export async function getCalls(personId?: string): Promise<Call[]> {
  const supabase = await createServerSupabase();
  const query = supabase
    .from("calls")
    .select("id,caller_id,about_id,called_on,note")
    .order("called_on", { ascending: false });
  const { data, error } = await (personId ? query.eq("about_id", personId) : query);

  if (error) {
    console.warn(`database calls failed: ${error.code}`);
    throw new ApiError("server_error");
  }

  return callsSchema
    .parse(data)
    .sort((first, second) => second.called_on.localeCompare(first.called_on));
}

/** What a call plan is made from. A page can start this before it knows the family. */
export const readCallRows = cache(async () => {
  const supabase = await createServerSupabase();
  const [choices, people, calls] = await Promise.all([
    supabase.from("nudges").select("about_id,every_days,snoozed_until,reminder,reminder_made_from"),
    supabase.from("people").select("id,phone,reminders_paused").is("removed_at", null),
    getCalls(),
  ]);

  if (choices.error || people.error) {
    console.warn("call reminders could not be read");
    throw new ApiError("server_error");
  }

  return {
    choiceRows: choicesSchema.parse(choices.data),
    peopleRows: peopleSchema.parse(people.data),
    calls,
  };
});

/** Who the signed-in person wants to call, how often, and if a call is due today. */
export async function getCallPlan(family: Family) {
  const { choiceRows, peopleRows, calls } = await readCallRows();
  const plan = family.people
    .filter(({ isMe }) => !isMe)
    .map((person) => {
      const choice = choiceRows.find((row) => row.about_id === person.id);

      return {
        person,
        phone: peopleRows.find(({ id }) => id === person.id)?.phone ?? null,
        everyDays: choice?.every_days ?? null,
        snoozedUntil: choice?.snoozed_until ?? null,
        saved: { reminder: choice?.reminder ?? null, madeFrom: choice?.reminder_made_from ?? null },
      };
    });
  const isPaused = peopleRows.find(({ id }) => id === family.me.id)?.reminders_paused ?? false;
  const myCalls = calls.filter((call) => call.caller_id === family.me.id);
  const due = isPaused
    ? null
    : findDueCall(
        plan.map(({ person, everyDays, snoozedUntil }) => ({
          personId: person.id,
          everyDays,
          snoozedUntil,
        })),
        myCalls.map((call) => ({ personId: call.about_id, calledOn: call.called_on })),
        getToday(),
      );
  const duePlan = due && plan.find(({ person }) => person.id === due.personId);

  return {
    people: plan,
    calls,
    isPaused,
    due:
      due && duePlan
        ? {
            ...duePlan,
            daysSince: due.daysSince,
            lastNote:
              myCalls.find(({ about_id: aboutId }) => aboutId === due.personId)?.note ?? null,
          }
        : null,
  };
}

export type CallPlan = Awaited<ReturnType<typeof getCallPlan>>;
export type DueReminder = NonNullable<CallPlan["due"]>;
