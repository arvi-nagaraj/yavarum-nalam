import { getWelcomeWords } from "@/server/language/get-welcome-words";
import { getSavedLanguage } from "@/server/language/request-language";
import { chooseInviteLanguage } from "@/server/family/join-actions";
import { WelcomeForm } from "@/components/welcome/welcome-form";
import { joinNames } from "@/shared/phrases/join-names";
import { createTitle } from "@/server/language/create-title";
import { Suspense } from "react";
import { JoinChoices } from "@/components/join/join-choices";
import { ButtonLink } from "@/components/ui/button";
import { KolamMark } from "@/components/ui/kolam-mark";
import { Loading } from "@/components/ui/loading";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { TwoSides } from "@/components/ui/two-sides";
import { FocusPage } from "@/components/ui/focus-page";
import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { getFamily } from "@/server/family/get-family";
import { peekInvite } from "@/server/family/peek-invite";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";

export const generateMetadata = createTitle("join", { robots: { index: false } });

type JoinPageProps = PageProps<"/[language]/join/[token]">;

export default function JoinPage(props: JoinPageProps) {
  return (
    <FocusPage>
      <span className="text-action">
        <KolamMark />
      </span>
      <Suspense fallback={<Loading />}>
        <Invite {...props} />
      </Suspense>
    </FocusPage>
  );
}

async function Invite({ params, searchParams }: JoinPageProps) {
  const { join, signIn, states, language } = await getPhrases();
  const [{ token }, { problem }] = await Promise.all([params, searchParams]);

  if (await getFamily()) {
    return (
      <MiddleBlock>
        <Message isPageTitle centered="onLaptop" title={join.alreadyTitle}>
          <ButtonLink href="/family">{join.goToFamily}</ButtonLink>
        </Message>
      </MiddleBlock>
    );
  }

  const invite = await peekInvite(token);

  if (!invite) {
    return (
      <MiddleBlock>
        <Message isPageTitle centered="onLaptop" title={join.invalidTitle} text={join.invalidText}>
          <ButtonLink look="second" href="/">
            {states.goHome}
          </ButtonLink>
        </Message>
      </MiddleBlock>
    );
  }

  if (!(await getSavedLanguage())) {
    return (
      <WelcomeForm
        words={getWelcomeWords(({ welcome }) => welcome.continue)}
        startLanguage={language}
        action={chooseInviteLanguage.bind(null, token)}
        buttonLook="main"
      />
    );
  }

  return (
    <TwoSides
      about={
        <>
          <h1 className="title">{fill(join.title, { inviter: invite.inviter })}</h1>
          {invite.others.length > 0 && (
            <p className="body yn-muted">
              {fill(join.with, { names: joinNames(invite.others, language) })}
            </p>
          )}
          <ul>
            {[
              join.promises[0],
              fill(join.onlyAdmin, { inviter: invite.inviter }),
              join.promises[1],
            ].map((promise) => (
              <li key={promise} className="body border-0 border-b border-solid border-line py-3">
                {promise}
              </li>
            ))}
          </ul>
        </>
      }
    >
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
    </TwoSides>
  );
}
