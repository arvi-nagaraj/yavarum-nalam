// Finds an emergency in plain code, so the numbers still appear when the AI is down.
// A false alarm only shows phone numbers. A miss could cost a life, so the list is broad.

const ENGLISH_WORDS =
  /\b(emergency|ambulance|unconscious|unresponsive|faint(s|ed|ing)?|collaps(e|es|ed|ing)|fell|fallen|had a fall|passed out|chest pains?|pain in (her|his|my|the) chest|heart attack|stroke|bleeding|choking|seizures?|fits|breathless|overdose)\b/i;
const CANNOT_BREATHE =
  /(can['’]?t|cannot|couldn['’]?t|not able to|unable to|trouble|difficulty|hard to|short of) breath|not (breathing|responding|waking)/i;
// Beginnings of words, because Tamil endings change with the speaker. "ரத்தம", not "ரத்த",
// so that blood pressure ("ரத்த அழுத்தம்") is not taken for bleeding.
const TAMIL_WORDS =
  /ஆம்புலன்ஸ்|அவசர|விழுந்|மயங்கி|மயக்க|மூச்சு|நெஞ்சு(ல)? ?வலி|மாரடைப்பு|வலிப்பு|பக்கவாத|நினைவில்ல|ரத்தம/;

export function hasEmergencyWords(question: string) {
  return [ENGLISH_WORDS, CANNOT_BREATHE, TAMIL_WORDS].some((words) => words.test(question));
}
