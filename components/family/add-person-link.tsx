import { ButtonLink } from "@/components/ui/button";
import { getPhrases } from "@/server/language/get-phrases";

/** Only the admin sees it. With nobody added yet it is the next thing to do, so it stands out. */
export async function AddPersonLink({ isNext }: { isNext: boolean }) {
  const { family } = await getPhrases();

  return (
    <div>
      <ButtonLink icon="addPerson" look={isNext ? "second" : "quiet"} href="/setup?add=yes">
        {family.addMember}
      </ButtonLink>
    </div>
  );
}
