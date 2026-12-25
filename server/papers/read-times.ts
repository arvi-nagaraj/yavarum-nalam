// Turns "1-0-1", "BD" or "OD, morning" into times of day.
// A pattern it doesn't fully know gives no times, so a person checks the written words.

type TimeOfDay = "morning" | "noon" | "evening" | "night" | "as_needed";

const TIMES_BY_WORD: Record<string, TimeOfDay[] | undefined> = {
  morning: ["morning"],
  noon: ["noon"],
  afternoon: ["noon"],
  evening: ["evening"],
  night: ["night"],
  hs: ["night"],
  bd: ["morning", "night"],
  sos: ["as_needed"],
};

const FILLER_WORDS = ["once", "a", "day", "daily", "in", "at", "the", "and"];
const THREE_PARTS: TimeOfDay[] = ["morning", "noon", "night"];
const FOUR_PARTS: TimeOfDay[] = ["morning", "noon", "evening", "night"];

export function readTimes(written: string | null | undefined) {
  const text = (written ?? "").toLowerCase().trim();
  const times = /^[01](\s*-\s*[01]){2,3}$/.test(text) ? readPattern(text) : readWords(text);

  return { times, needsCheck: times.length === 0 };
}

function readPattern(text: string) {
  const parts = text.split("-").map((part) => part.trim());
  const names = parts.length === 3 ? THREE_PARTS : FOUR_PARTS;

  return names.filter((_name, index) => parts[index] === "1");
}

function readWords(text: string) {
  const words = text
    .replaceAll(".", "")
    .split(/[\s,]+/)
    .filter(Boolean);
  const isOnceADay = words.includes("od") || words.includes("once");
  const timeWords = words.filter((word) => word !== "od" && !FILLER_WORDS.includes(word));
  const times = new Set<TimeOfDay>();

  for (const word of timeWords) {
    const known = TIMES_BY_WORD[word];

    if (!known) {
      return [];
    }

    known.forEach((time) => times.add(time));
  }

  // "Once a day" with two times contradicts itself.
  return isOnceADay && times.size > 1 ? [] : [...times];
}
