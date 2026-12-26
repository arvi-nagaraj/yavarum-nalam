import { addDays } from "@/server/calls/find-due-call";
import { getCallPlan } from "@/server/calls/get-calls";
import { buildCalendarFile, buildGoogleCalendarAddress } from "@/server/calls/build-calendar-event";
import { getFamily } from "@/server/family/get-family";
import { getRequestPhrases } from "@/server/language/request-language";
import { getToday } from "@/shared/format-date";
import { fill } from "@/shared/phrases/fill";

/** Opened as a page by the calendar icon, so it gives a calendar event and not JSON. */
export async function GET(request: Request, { params }: { params: Promise<{ personId: string }> }) {
  const { personId } = await params;
  const family = await getFamily();
  const plan = family && (await getCallPlan(family));
  const choice = plan?.people.find(({ person }) => person.id === personId);

  if (!choice?.everyDays) {
    return new Response(null, { status: 404 });
  }

  const { calls } = await getRequestPhrases();
  const event = {
    id: `${family?.me.id}-${personId}`,
    title: fill(calls.calendarTitle, { name: choice.person.name }),
    startsOn: addDays(getToday(), choice.everyDays),
    everyDays: choice.everyDays,
  };

  if (/android/i.test(request.headers.get("user-agent") ?? "")) {
    return Response.redirect(buildGoogleCalendarAddress(event));
  }

  return new Response(buildCalendarFile(event), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="call.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
