import { fill } from "@/shared/phrases/fill";
import { RELATIONS } from "@/shared/relations";
import type { Phrases } from "@/shared/phrases/phrases";

type KnownPerson = { name: string; fullName: string | null; relation: string | null };

/** The full name first, then what the viewer calls them and who they are to the viewer. */
export function introducePerson(
  { name, fullName, relation }: KnownPerson,
  isViewer: boolean,
  { family, relations }: Pick<Phrases, "family" | "relations">,
) {
  const title = fullName || name;

  if (isViewer) {
    return { title, line: family.you };
  }

  const known = RELATIONS.find((one) => one === relation);
  const word = known && relations[known];
  const calledName = name === title ? null : name;

  // Some words are a list, such as "दादी / नानी". Which one she is was never asked.
  if (!word || /[/,]/.test(word)) {
    return { title, line: calledName };
  }

  // Only English has capitals, and "your Grandmother" would look wrong.
  const values = { name, relation: word.toLowerCase() };

  return { title, line: fill(calledName ? family.calledAndRelated : family.related, values) };
}
