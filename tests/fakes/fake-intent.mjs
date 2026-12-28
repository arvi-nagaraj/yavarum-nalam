// Stands in for Sarvam on a laptop and in tests. Simple word rules, so it says nothing about
// how well the real model understands people.

const ADVICE_WORDS =
  /\bcan (i|you|he|she|we|they)\b|\b(should|okay|stop|high|low|right one)\b|லாம|லாம்|பரவாயில்லை|அதிகமா\?|சரியான/i;
const MEDICINE_WORDS = /\b(tablets?|medicines?|takes?|taking|pills?)\b|மாத்திரை/i;
const PRESCRIBER_WORDS = /\b(who (gave|prescribed)|which doctor|prescribe)\b/i;
const READING_WORDS = /\b(sugar|hba1c|tsh|haemoglobin|report|results?)\b/i;

const NEWS_WORDS = /^how (is|has|are)\b/i;
const EMERGENCY_WORDS = /\b(fell|unconscious|not breathing)\b|விழுந்/i;
const SHE_OR_HE = /\b(she|he|her|his)\b|அவங்க/i;
const RELATIONS = { paati: "grandmother", பாட்டி: "grandmother", appa: "father", அப்பா: "father" };

/**
 * Says what is asked, and which family word or name is in the text.
 * @param {{ spoken_text: string, family?: { id: string, name: string }[] }} input
 */
export function createFakeIntent({ spoken_text: text, family = [] }) {
  const lowerText = text.toLowerCase();
  const word = Object.keys(RELATIONS).find((name) => lowerText.includes(name));
  const named = family.filter(({ name }) => lowerText.includes(name.toLowerCase()));
  const pronoun = SHE_OR_HE.test(text) ? "she_or_he" : "nobody";

  return JSON.stringify({
    type: chooseType(text),
    person_words: word ? [word] : named.map(({ name }) => name),
    own_word: null,
    named_by: word ? "relation" : named.length > 0 ? "name" : pronoun,
    relation: word ? RELATIONS[word] : null,
    people: named.map(({ id }) => id),
    sure: true,
  });
}

export function chooseType(question) {
  if (EMERGENCY_WORDS.test(question)) {
    return "ask_emergency";
  }

  if (NEWS_WORDS.test(question)) {
    return "ask_recent_news";
  }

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
