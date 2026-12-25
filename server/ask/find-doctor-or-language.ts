// Finds a doctor's name or a language in the sentence itself, because Sarvam sometimes drops them.

import { hasSound } from "@/server/ask/match-name";

const DOCTOR_IN_ENGLISH = /\b(?:[Dd][Rr]\b\.?|[Dd]octor)\s*(\p{Lu}\p{Ll}+)/u;
const DOCTOR_IN_TAMIL = /டாக்டர்\.?\s+([\p{L}\p{M}]+)/u;

const LANGUAGE_WORDS = [
  { code: "ta", words: /tamil|தமிழ்|தமிழ|ತಮಿಳು|तमिल/i },
  { code: "kn", words: /kannada|கன்னட|ಕನ್ನಡ|कन्नड/i },
  // "இந்தியா" is India, not Hindi.
  { code: "hi", words: /hindi|ஹிந்தி|இந்தி(?!ய)|ಹಿಂದಿ|हिन्दी|हिंदी/i },
  { code: "en", words: /english|ஆங்கில|இங்கிலீஷ்|ಇಂಗ್ಲಿಷ್|अंग्रेज़ी|अंग्रेजी|इंग्लिश/i },
] as const;

/** Known doctors are needed for Tamil, where the name and its ending are one word. */
export function findDoctorName(text: string, knownDoctors: string[]) {
  const inEnglish = DOCTOR_IN_ENGLISH.exec(text)?.[1];

  if (inEnglish) {
    return `Dr. ${inEnglish}`;
  }

  const inTamil = DOCTOR_IN_TAMIL.exec(text)?.[1];
  const matches = knownDoctors.filter(
    (doctor) => inTamil && hasSound(inTamil, doctor.replace(/^Dr\.?\s*/i, "")),
  );

  return matches.length === 1 ? matches[0] : null;
}

/** Null when no language or more than one is named, so the app asks which. */
export function findLanguage(text: string) {
  const found = LANGUAGE_WORDS.filter(({ words }) => words.test(text));

  return found.length === 1 ? found[0].code : null;
}
