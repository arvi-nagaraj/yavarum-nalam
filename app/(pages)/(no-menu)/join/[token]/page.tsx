import { Suspense } from "react";
import { JoinChoices } from "@/components/join/join-choices";
import { ButtonLink } from "@/components/ui/button";
import { KolamMark } from "@/components/ui/kolam-mark";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { NarrowPage } from "@/components/ui/narrow-page";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { getFamily } from "@/server/family/get-family";
import { peekInvite } from "@/server/family/peek-invite";
import { phrases } from "@/shared/phrases/en";

const { join, titles, signIn } = phrases;

export const metadata = { title: titles.join, robots: { index: false } };

type JoinPageProps = PageProps<"/join/[token]">;

export default function JoinPage(props: JoinPageProps) {
  return (
    <NarrowPage>
      <span className="text-action">
        <KolamMark />
      </span>
      <Suspense fallback={<Loading />}>
        <Invite {...props} />
      </Suspense>
    </NarrowPage>
  );
}

async function Invite({ params, searchParams }: JoinPageProps) {
  const [{ token }, { problem }] = await Promise.all([params, searchParams]);

  if (await getFamily()) {
    return (
      <Message isPageTitle title={join.alreadyTitle}>
        <ButtonLink href="/family">{join.goToFamily}</ButtonLink>
      </Message>
    );
  }

  const invite = await peekInvite(token);

  if (!invite) {
    return <Message isPageTitle title={join.invalidTitle} text={join.invalidText} />;
  }

  return (
    <>
      <h1 className="title">{join.title(invite.inviter)}</h1>
      {invite.others.length > 0 && (
        <p className="body yn-muted">{join.with(formatNames(invite.others))}</p>
      )}
      <ul>
        {[join.promises[0], join.onlyAdmin(invite.inviter), join.promises[1]].map((promise) => (
          <li key={promise} className="body border-0 border-b border-solid border-line py-3">
            {promise}
          </li>
        ))}
      </ul>
      <div className="yn-foot">
        {problem && (
          <p role="alert" className="body-strong">
            {problem === "sign-in" ? signIn.failed : join.failed}
          </p>
        )}
        <JoinChoices
          token={token}
          personName={invite.personName}
          isSignedIn={(await getSignedInUser()) !== null}
        />
      </div>
    </>
  );
}

function formatNames(names: string[]) {
  return new Intl.ListFormat("en").format(names);
}
