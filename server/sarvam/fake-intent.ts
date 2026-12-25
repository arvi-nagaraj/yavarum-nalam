// Stands in for Sarvam on a laptop and in tests. Simple word rules, so it says nothing about
// how well the real model understands people.

const ADVICE_WORDS =
  /\bcan (i|you|he|she|we|they)\b|\b(should|okay|stop|high|low|right one)\b|லாம|லாம்|பரவாயில்லை|அதிகமா\?|சரியான/i;
const MEDICINE_WORDS = /\b(tablets?|medicines?|takes?|taking|pills?)\b|மாத்திரை/i;
const TOPIC_WORDS = /\b(?:for|at)\s+(?:(?:her|his|their|the)\s+)?([a-z]+)/i;

export function createFakeIntent(question: string, knownNames: string[]) {
  const lowerQuestion = question.toLowerCase();
  const person = knownNames.find((name) => lowerQuestion.includes(name.toLowerCase())) ?? null;

  return JSON.stringify({
    type: chooseType(question),
    person,
    topic: question.match(TOPIC_WORDS)?.[1] ?? null,
    period: null,
    sure: true,
  });
}

function chooseType(question: string) {
  if (ADVICE_WORDS.test(question)) {
    return "ask_advice";
  }

  return MEDICINE_WORDS.test(question) ? "ask_medicines" : "unknown";
}
