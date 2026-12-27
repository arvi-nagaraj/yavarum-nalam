import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { getPhrases } from "@/server/language/get-phrases";

const ADD_PATH = "/setup?add=yes";

/** Only the admin sees it. With nobody added yet it is the next thing to do, so it has words. */
export async function AddPersonLink({ hasWords }: { hasWords: boolean }) {
  const { family } = await getPhrases();

  return hasWords ? (
    <ButtonLink icon="addPerson" look="second" href={ADD_PATH}>
      {family.addMember}
    </ButtonLink>
  ) : (
    <Link href={ADD_PATH} aria-label={family.addMember} className={ROUND_BUTTON_CLASSES.second}>
      <Icon name="addPerson" />
    </Link>
  );
}
