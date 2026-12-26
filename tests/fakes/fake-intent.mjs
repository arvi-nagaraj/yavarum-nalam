// Stands in for Sarvam on a laptop and in tests. Simple word rules, so it says nothing about
// how well the real model understands people.

const ADVICE_WORDS =
  /\bcan (i|you|he|she|we|they)\b|\b(should|okay|stop|high|low|right one)\b|லாம|லாம்|பரவாயில்லை|அதிகமா\?|சரியான/i;
const MEDICINE_WORDS = /\b(tablets?|medicines?|takes?|taking|pills?)\b|மாத்திரை/i;
const PRESCRIBER_WORDS = /\b(who (gave|prescribed)|which doctor|prescribe)\b/i;
const READING_WORDS = /\b(sugar|hba1c|tsh|haemoglobin|report|results?)\b/i;
const TOPIC_WORDS = /\b(?:for|at)\s+(?:(?:her|his|their|the)\s+)?([a-z]+)/i;

const TIME_WORDS = /\b(morning|noon|evening|night)\b/i;
const POINTING_WORDS = /\b(that|it)\b|அந்த/i;

// The app finds the person itself, so the fake names nobody.
export function createFakeIntent(question, input = {}) {
  const { saved_items: items = [], last_answer_items: shown = [] } = input;
  const timeOfDay = question.match(TIME_WORDS)?.[1].toLowerCase() ?? null;
  const topic = question.match(READING_WORDS)?.[1] ?? question.match(TOPIC_WORDS)?.[1] ?? null;
  const type = chooseType(question);
  const kind = type === "ask_readings" ? "test" : "medicine";
  const words = question.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const named = items
    .filter((item) => item.kind === kind)
    .filter(({ name, purpose }) =>
      `${name} ${purpose ?? ""}`
        .toLowerCase()
        .match(/[a-z0-9]{3,}/g)
        .some((word) => words.includes(word)),
    )
    .map(({ id }) => id);
  const pointsBack = named.length === 0 && shown.length > 0 && POINTING_WORDS.test(question);
  const isMissing = named.length === 0 && topic && topic !== timeOfDay;

  return JSON.stringify({
    type,
    person: null,
    topic: topic === timeOfDay ? null : topic,
    points_back: pointsBack,
    scope: named.length > 0 ? "some" : isMissing ? "missing" : "all",
    items: named,
    time_of_day: timeOfDay,
    period: null,
    from_date: null,
    to_date: null,
    sure: true,
  });
}

function chooseType(question) {
  if (ADVICE_WORDS.test(question)) {
    return "ask_advice";
  }

  if (PRESCRIBER_WORDS.test(question)) {
    return "ask_prescriber";
  }

  if (MEDICINE_WORDS.test(question)) {
    return "ask_medicines";
  }

  return READING_WORDS.test(question) ? "ask_readings" : "unknown";
}
