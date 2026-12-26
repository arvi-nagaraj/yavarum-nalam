import { Suspense } from "react";
import { Loading } from "@/components/ui/loading";
import { WelcomeForm } from "@/components/welcome/welcome-form";
import { startDemo, startGoogleSignIn } from "@/server/access/sign-in-actions";
import { isDemoSignIn } from "@/server/config";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";
import { getWelcomeWords } from "@/server/language/get-welcome-words";

export const generateMetadata = createTitle("welcome", { robots: { index: false } });

type WelcomePageProps = PageProps<"/[language]/welcome">;

/** Choose a language, and start. People also come back here when they need to sign in. */
export default function WelcomePage({ searchParams }: WelcomePageProps) {
  return (
    <div className="yn-green flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-phone-width flex-1 flex-col gap-4 px-5 pt-7 pb-5">
        <Suspense fallback={<Loading />}>
          <Welcome searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

/** "next" is the page someone wanted before they were asked to sign in. */
async function Welcome({ searchParams }: Pick<WelcomePageProps, "searchParams">) {
  const { language } = await getPhrases();
  const { problem, next } = await searchParams;
  const isDemo = isDemoSignIn();
  const words = getWelcomeWords(
    ({ signIn }) => (isDemo ? signIn.startDemo : signIn.continueWithGoogle),
    ({ signIn }) => {
      if (!problem) {
        return null;
      }

      return problem === "connection" ? signIn.noConnection : signIn.failed;
    },
  );

  return (
    <WelcomeForm
      words={words}
      startLanguage={language}
      action={isDemo ? startDemo : startGoogleSignIn}
      next={typeof next === "string" ? next : undefined}
    />
  );
}
