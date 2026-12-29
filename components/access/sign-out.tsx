import { SignOutButton } from "@/components/access/sign-out-button";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { getFamily } from "@/server/family/get-family";
import { getPhrases } from "@/server/language/get-phrases";

/** Shows nothing to someone who isn't signed in, because emergency numbers are open to all. */
export async function SignOut({ place }: { place: "menu" | "settings" }) {
  const user = await getSignedInUser();

  if (!user) {
    return null;
  }

  return (
    <SignOutButton place={place} warning={user.isAnonymous ? await getWarning() : undefined} />
  );
}

async function getWarning() {
  const { settings } = await getPhrases();
  // The menu is on every page, so a family that can't be read must not take the page down.
  const family = await getFamily().catch(() => null);

  // Nobody can send the admin a new link.
  return family?.me.isAdmin ? settings.adminSignOutWarning : settings.signOutWarning;
}
