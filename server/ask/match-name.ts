// Compares one spoken word with a name, across Tamil and English letters and Tamil endings.

import { FAMILY_WORDS } from "@/shared/family-words";

// Endings such as "to", "of" and "with", after a name that ends in a vowel.
const TAMIL_ENDINGS =
  /^(வ|ய)?(க்கு|ுக்கு|க்கும்|ுக்கும்|ுக்காக|க்காக|ோட|ோடு|ஓட|ுடைய|ை|ையும்|ும்|ே|ா|ால|ால்|ிடம்|ின்|தான்|கிட்ட|கிட்டே|கிட்டயும்|கூட)?$/;
const SOUND_ENDINGS =
  /^(v|y)?(u?ku(m|aka)?|ota|otu|utaiya|ai|aiyum|um|e|a|al|itam|in|tan|kita|kite|kitayum|kuta|s)?$/;

const TAMIL_CONSONANTS: Record<string, string | undefined> = {
  க: "k",
  ங: "n",
  ச: "s",
  ஜ: "j",
  ஞ: "n",
  ட: "t",
  ண: "n",
  த: "t",
  ந: "n",
  ன: "n",
  ப: "p",
  ம: "m",
  ய: "y",
  ர: "r",
  ற: "r",
  ல: "l",
  ள: "l",
  ழ: "l",
  வ: "v",
  ஷ: "s",
  ஸ: "s",
  ஹ: "",
};
const TAMIL_VOWELS: Record<string, string | undefined> = {
  அ: "a",
  ஆ: "a",
  இ: "i",
  ஈ: "i",
  உ: "u",
  ஊ: "u",
  எ: "e",
  ஏ: "e",
  ஐ: "ai",
  ஒ: "o",
  ஓ: "o",
  "ா": "a",
  "ி": "i",
  "ீ": "i",
  "ு": "u",
  "ூ": "u",
  "ெ": "e",
  "ே": "e",
  "ை": "ai",
  "ொ": "o",
  "ோ": "o",
  "ௌ": "au",
};
const NO_VOWEL = "்";

export function isTamil(word: string) {
  return /\p{Script=Tamil}/u.test(word);
}

/** The English spelling of a family word such as "அம்மாவோட", or null if it isn't one. */
export function readFamilyWord(word: string) {
  // Spelling must match, not only sound: "பாதி" (half) sounds like "பாட்டி", and "that" like "dad".
  const spelling = word.trim().toLowerCase();
  const found = FAMILY_WORDS.find(({ english, tamil }) =>
    isTamil(word)
      ? tamil.some((name) => hasTamilEnding(spelling, name))
      : english.some((name) => hasEnglishEnding(spelling, name)),
  );

  return found?.english[0] ?? null;
}

function hasTamilEnding(word: string, name: string) {
  return word.startsWith(name) && TAMIL_ENDINGS.test(word.slice(name.length));
}

function hasEnglishEnding(word: string, name: string) {
  return word.startsWith(name) && SOUND_ENDINGS.test(getSound(word.slice(name.length)));
}

/** "அகிலாவுக்கு" and "Akhila" have the same sound once the ending is taken off. */
export function hasSound(word: string, name: string) {
  const wordSound = getSound(word);
  const nameSound = getSound(name);

  return wordSound.startsWith(nameSound) && SOUND_ENDINGS.test(wordSound.slice(nameSound.length));
}

/** Looser than hasSound: "லட்சுமி" is Lakshmi. Only for names that a person checks afterwards. */
export function hasSameConsonants(word: string, name: string) {
  const nameConsonants = getConsonants(name);

  // With fewer than three, unrelated words match by chance.
  return nameConsonants.length >= 3 && getConsonants(word).startsWith(nameConsonants);
}

function getConsonants(word: string) {
  // Tamil writes the "ksh" in Lakshmi as "tch".
  return getSound(word)
    .replace(/[aeiouy]/g, "")
    .replace(/ts/g, "ks");
}

/** Rough English letters for a word, so that both ways of writing a name come out the same. */
function getSound(word: string) {
  const letters = isTamil(word) ? spellInEnglish(word.normalize("NFC")) : word.toLowerCase();

  return letters
    .replace(/([bcdgjkpst])h/g, "$1")
    .replace(/g/g, "k")
    .replace(/d/g, "t")
    .replace(/b/g, "p")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/w/g, "v")
    .replace(/(.)\1+/g, "$1")
    .replace(/^([kpt])r/, "$1ir");
}

function spellInEnglish(word: string) {
  let spelling = "";

  for (const [index, letter] of [...word].entries()) {
    const next = [...word][index + 1];
    const consonant = TAMIL_CONSONANTS[letter];
    const hasOwnVowel = next !== NO_VOWEL && !(next && isVowelSign(next));

    spelling += consonant === undefined ? (TAMIL_VOWELS[letter] ?? "") : consonant;
    // A Tamil consonant carries an "a" unless a sign after it says otherwise.
    spelling += consonant !== undefined && hasOwnVowel ? "a" : "";
  }

  return spelling;
}

function isVowelSign(letter: string) {
  return /\p{Mark}/u.test(letter);
}
