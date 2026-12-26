import { loadPhrases } from "@/server/language/load-phrases";
import { LANGUAGES, type Language } from "@/shared/languages";
import type { WelcomeWords } from "@/components/welcome/welcome-form";
import type { Phrases } from "@/shared/phrases/phrases";

/** The welcome screen's words in every language, because nobody has chosen one yet. */
export function getWelcomeWords(
  getButton: (phrases: Phrases) => string,
  getProblem: (phrases: Phrases) => string | null = () => null,
) {
  return Object.fromEntries(
    LANGUAGES.map((language) => {
      const phrases = loadPhrases(language);
      const { question, beta, changeLater } = phrases.welcome;
      const words: WelcomeWords = {
        question,
        beta,
        changeLater,
        button: getButton(phrases),
        problem: getProblem(phrases),
      };

      return [language, words];
    }),
  ) as Record<Language, WelcomeWords>;
}
