// Finds an emergency in plain code, so the numbers appear at once, even when the AI is down.
// Sarvam still reads every question, to catch what these words miss.
// A false alarm only shows phone numbers. A miss could cost a life, so the list is broad.

const ENGLISH_WORDS =
  /\b(emergency|ambulance|unconscious|unresponsive|faint(s|ed|ing)?|collaps(e|es|ed|ing)|fell|fallen|had a fall|passed out|chest pains?|pain in (her|his|my|the) chest|heart attack|stroke|bleeding|choking|seizures?|fits|breathless|overdose)\b/i;
const NOT_BREATHING_OR_WAKING =
  /(can['’]?t|cannot|couldn['’]?t|not able to|unable to|trouble|difficulty|hard to|short of) breath|(not|n['’]?t|stop(s|ped)?|never) (breath|respond|wak)|no pulse/i;
// Beginnings of words, because Tamil endings change with the speaker. "ரத்தம", not "ரத்த",
// so that blood pressure ("ரத்த அழுத்தம்") is not taken for bleeding.
const TAMIL_WORDS =
  /ஆம்புலன்ஸ்|அவசர|விழுந்|மயங்கி|மயக்க|மூச்சு|நெஞ்சு(ல)? ?வலி|மாரடைப்பு|வலிப்பு|பக்கவாத|நினைவில்ல|ரத்தம/;

const TAMIL_IN_ENGLISH_LETTERS =
  /\b(vi(zh|l|zhl)un[dt]h?|ma(y|i)angi|mayak+am|moo?chu|nenju ?vali|maar?adaippu)/i;
const HINDI_WORDS =
  /एम्बुलेंस|एंबुलेंस|आपातकाल|गिर (ग|प)|बेहोश|(सांस|साँस) नहीं|(सीने|छाती) में दर्द|दिल का दौरा|खून बह/;
const KANNADA_WORDS = /ಆಂಬ್ಯುಲೆನ್ಸ್|ತುರ್ತು|ಬಿದ್ದ|ಪ್ರಜ್ಞೆ|ಉಸಿರಾಟ|ಉಸಿರಾಡ|ಎದೆ ?ನೋವು|ಹೃದಯಾಘಾತ|ರಕ್ತಸ್ರಾವ/;
const ALL_WORDS = [
  ENGLISH_WORDS,
  NOT_BREATHING_OR_WAKING,
  TAMIL_WORDS,
  TAMIL_IN_ENGLISH_LETTERS,
  HINDI_WORDS,
  KANNADA_WORDS,
];

export function hasEmergencyWords(question: string) {
  return ALL_WORDS.some((words) => words.test(question));
}
