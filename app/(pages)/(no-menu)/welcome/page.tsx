import { cookies } from "next/headers";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { LanguageChoice } from "@/components/welcome/language-choice";
import { startGoogleSignIn } from "@/server/access/sign-in-actions";
import { LANGUAGE_COOKIE } from "@/server/access/language-cookie";
import { LANGUAGES, languageSchema } from "@/shared/languages";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.welcome };

const { states, titles, welcome } = phrases;

export default function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  return (
    <div className="yn-green flex flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-phone-width flex-1 flex-col gap-4 px-5 pt-7 pb-5">
        <h1 className="display">{titles.welcome}</h1>
        <Suspense fallback={<Message isWaiting title={states.loading} />}>
          <SignInForm searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

async function SignInForm({ searchParams }: Pick<PageProps<"/welcome">, "searchParams">) {
  const { problem, next } = await searchParams;
  const savedLanguage = languageSchema.safeParse((await cookies()).get(LANGUAGE_COOKIE)?.value);

  return (
    <form action={startGoogleSignIn} className="flex flex-1 flex-col gap-4">
      {problem && (
        <p role="alert" className="body-strong">
          {problem === "connection" ? welcome.noConnection : welcome.signInFailed}
        </p>
      )}
      <LanguageChoice chosen={savedLanguage.data ?? LANGUAGES[0]} />
      {typeof next === "string" && <input type="hidden" name="next" value={next} />}
      <div className="yn-foot">
        <Button type="submit" look="onHeader">
          {welcome.continueWithGoogle}
        </Button>
        <p className="small yn-muted yn-center">{welcome.changeLater}</p>
      </div>
    </form>
  );
}
