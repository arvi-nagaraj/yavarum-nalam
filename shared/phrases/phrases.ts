import type { Language } from "@/shared/languages";
import type { phrases } from "@/shared/phrases/en";

/** The same shape as the English words, holding any language's. */
type AnyWords<Words> = Words extends string
  ? string
  : Words extends readonly (infer Item)[]
    ? readonly AnyWords<Item>[]
    : { readonly [Name in keyof Words]: AnyWords<Words[Name]> };

/** Every word the app shows, in one language. */
export type Phrases = AnyWords<Omit<typeof phrases, "language">> & { readonly language: Language };
