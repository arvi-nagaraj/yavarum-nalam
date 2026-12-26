// A repeating event for the phone's own calendar, which can remind someone while the app is closed.
// It says only who to call: a calendar may be shared, or shown on a lock screen.

type CalendarEvent = { id: string; title: string; startsOn: string; everyDays: number };

// 6 PM in India. The calendar then shows it at the right moment wherever the phone is.
const START_TIME = "T123000Z";
const END_TIME = "T124500Z";

export function buildCalendarFile({ id, title, startsOn, everyDays }: CalendarEvent) {
  const day = startsOn.replaceAll("-", "");
  // The format gives these four a meaning of their own.
  const safeTitle = title.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Yavarum Nalam//Call reminders//EN",
    "BEGIN:VEVENT",
    // The same ID each time, so adding it again changes the event and doesn't make a second one.
    `UID:${id}@yavarum-nalam`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART:${day}${START_TIME}`,
    `DTEND:${day}${END_TIME}`,
    `RRULE:FREQ=DAILY;INTERVAL=${everyDays}`,
    `SUMMARY:${safeTitle}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${safeTitle}`,
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** Android has no app that opens a calendar file, but its calendar opens this address. */
export function buildGoogleCalendarAddress({ title, startsOn, everyDays }: CalendarEvent) {
  const day = startsOn.replaceAll("-", "");
  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${day}${START_TIME}/${day}${END_TIME}`,
    recur: `RRULE:FREQ=DAILY;INTERVAL=${everyDays}`,
  });

  return `https://calendar.google.com/calendar/render?${query}`;
}
