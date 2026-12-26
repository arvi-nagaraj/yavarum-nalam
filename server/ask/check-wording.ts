// Checks a sentence Sarvam wrote before a family sees it, then fills its blanks from the records.
// It can't catch every odd sentence, so the saved facts are always shown below the answer.

import { ANSWER_LANGUAGES, type AnswerLanguage } from "@/shared/phrases/answer-words";
import type { AnswerFacts, BlankName } from "@/server/ask/answer-facts";

const LONGEST_SENTENCE_LETTERS = 240;
const LONGEST_NEXT_QUESTION_LETTERS = 100;
const BLANK = /\{([a-z]+)\}/g;

const SCRIPTS: Record<AnswerLanguage, RegExp> = {
  en: /\p{Script=Latin}/u,
  ta: /\p{Script=Tamil}/u,
  kn: /\p{Script=Kannada}/u,
  hi: /\p{Script=Devanagari}/u,
};

// People mix these into every language. Any other English word could be a medicine.
const EVERYDAY_WORDS =
  /\b(tablets?|medicines?|doctor|tests?|reports?|results?|prescribed?|prescriptions?)\b/gi;

// "Doesn't take", "stopped" or "high" would be a claim that nobody has confirmed.
const CLAIMS: Record<AnswerLanguage, RegExp> = {
  en: /\b(not?|never|none|\w+n[’']t|stop\w*|good|bad|high|low|normal|safe|fine|should|must)\b/i,
  ta: startsWord("இல்ல|வேண்டா|கூடாது|நிறுத்த|நல்ல|மோச|அதிக|கம்மி|குறைவ|குறைஞ்ச|சரியா|பாதுகாப்"),
  kn: startsWord("ಇಲ್ಲ|ಬೇಡ|ನಿಲ್ಲಿಸ|ಒಳ್ಳೆ|ಕೆಟ್ಟ|ಹೆಚ್ಚ|ಕಡಿಮೆ|ಸರಿಯಾ|ಸುರಕ್ಷಿತ"),
  hi: startsWord("नहीं|मत|बंद|अच्छ|बुर|ज़्यादा|ज्यादा|कम|ठीक|सही|सुरक्षित"),
};

// These are facts, so they must come from a blank.
const OWN_FACTS: Record<AnswerLanguage, RegExp> = {
  en: /\b(once|twice|two|three|four|five|six|seven|eight|nine|ten|morning|noon|afternoon|evening|night|daily|days?|before|after|food|meals?|mg|ml|hours?|weeks?|months?)\b/i,
  ta: startsWord(
    "காலை|மதிய|மாலை|சாயங்கால|இரவு|ராத்திரி|சாப்பாட்|உணவு|முன்|அப்புற|பிறகு|தினமும்|தினசரி|நாள்|வேளை|ரெண்டு|இரண்டு|மூணு|மூன்று",
  ),
  kn: startsWord("ಬೆಳಿಗ್ಗೆ|ಬೆಳಗ್ಗೆ|ಮಧ್ಯಾಹ್ನ|ಸಂಜೆ|ರಾತ್ರಿ|ಊಟ|ಮೊದಲು|ಮುಂಚೆ|ನಂತರ|ಪ್ರತಿದಿನ|ದಿನ|ಎರಡು|ಮೂರು"),
  hi: startsWord("सुबह|दोपहर|शाम|रात|खाने|पहले|बाद|रोज|दिन|दो(?![\\p{L}\\p{M}])|तीन"),
};

type Wording = { language: AnswerLanguage; text: string };

/** Gives null for a sentence with a blank we don't know, or with any fact of its own. */
export function fillSentence({ language, text }: Wording, facts: AnswerFacts, names: string[]) {
  const used = findBlanks(text);
  const isComplete = facts.mustUse.every((blank) => used.includes(blank));

  if (!isComplete || new Set(used).size !== used.length || text.length > LONGEST_SENTENCE_LETTERS) {
    return null;
  }

  const ownWords = text.replace(BLANK, " ");
  const isSafe = isPlainWording(ownWords, language, names) && !OWN_FACTS[language].test(ownWords);

  return isSafe ? fillBlanks(text, facts, language) : null;
}

/** A question may ask about a time of day, but not suggest that a value is good or bad. */
export function fillNextQuestion({ language, text }: Wording, facts: AnswerFacts, names: string[]) {
  const isAllowed =
    text.trim().endsWith("?") &&
    // In English, a small letter or a name at the start means that words are missing.
    (language !== "en" || /^\s*\p{Lu}/u.test(text)) &&
    text.length <= LONGEST_NEXT_QUESTION_LETTERS &&
    ["", "person"].includes(findBlanks(text).join()) &&
    isPlainWording(text.replace(BLANK, " "), language, names);

  return isAllowed ? fillBlanks(text, facts, language) : null;
}

/** Gives null when the text uses a blank that has no fact behind it. */
export function fillBlanks(text: string, { blanks }: AnswerFacts, language: AnswerLanguage) {
  if (findBlanks(text).some((blank) => !blanks[blank as BlankName])) {
    return null;
  }

  return (
    text
      .replace(BLANK, (blank, name: BlankName) => blanks[name]?.(language) ?? blank)
      .replace(/\s+/g, " ")
      // Sarvam sometimes ends with a stray dash.
      .replace(/[\s-]+$/, "")
      .trim()
  );
}

/** "names" are the medicines this family has saved, which must come from a blank. */
function isPlainWording(ownWords: string, language: AnswerLanguage, names: string[]) {
  const lowerText = ownWords.toLowerCase();

  return (
    !/[\p{N}{}<>*_/]/u.test(ownWords) &&
    !names.some((name) => lowerText.includes(name.toLowerCase())) &&
    !CLAIMS[language].test(ownWords) &&
    isInOneLanguage(ownWords, language)
  );
}

function isInOneLanguage(ownWords: string, language: AnswerLanguage) {
  const hasOther = ANSWER_LANGUAGES.some(
    (other) => other !== language && other !== "en" && SCRIPTS[other].test(ownWords),
  );

  if (hasOther || !SCRIPTS[language].test(ownWords)) {
    return false;
  }

  if (language === "en") {
    // A capital letter inside a sentence is a name, and a name must come from a blank.
    return !/[^.!?\s]\s+(?!I\b)\p{Lu}/u.test(ownWords.trim());
  }

  return !/\p{Script=Latin}/u.test(ownWords.replace(EVERYDAY_WORDS, ""));
}

function findBlanks(text: string) {
  return [...text.matchAll(BLANK)].map(([, name]) => name);
}

/** Matches the start of a word, because Indian languages add endings to it. */
function startsWord(words: string) {
  return new RegExp(`(?<![\\p{L}\\p{M}])(?:${words})`, "u");
}
