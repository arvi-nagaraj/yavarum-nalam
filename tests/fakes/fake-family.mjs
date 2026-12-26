// Finds simple English sentences about a family, such as "My father, we call him Appa."
// Only for tests and for working without Sarvam. It says nothing about the real model.

const PERSON =
  /\bmy (mother|father|grandmother|grandfather|sister|brother|son|daughter|wife|husband)\b(?:,? (?:we call (?:him|her) )?([A-Z][a-z]+))?/g;

export function createFakeFamily(text) {
  const phrases = [...text.replace(/\bMy\b/g, "my").matchAll(PERSON)].map(
    ([exactWords, relation, name]) => ({
      exactWords,
      people: [{ homeWord: name ?? null, ownName: null, relation }],
    }),
  );

  return JSON.stringify({ phrases });
}
