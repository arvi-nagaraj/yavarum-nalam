import { notFound, redirect } from "next/navigation";
import { getFamily } from "@/server/family/get-family";

/** For pages about one person. Someone from another family simply isn't found. */
export async function findPersonForPage(personId: string) {
  const family = await getFamily();

  if (!family) {
    redirect("/setup");
  }

  const person = family.people.find(({ id }) => id === personId);

  return person ? { family, person } : notFound();
}
