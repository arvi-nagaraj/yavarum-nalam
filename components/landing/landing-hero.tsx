import { LanguageSelect } from "@/components/language/language-select";
import { ButtonLink } from "@/components/ui/button";
import { PlayableKolam } from "@/components/ui/playable-kolam";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { SubmitButton } from "@/components/ui/submit-button";
import { isDemoSignIn } from "@/server/config";
import { startSampleFamily } from "@/server/family/start-sample-family";
import { getPhrases } from "@/server/language/get-phrases";

export async function LandingHero() {
  const { app, landing, sample } = await getPhrases();
  return (
    <div className="yn-green">
      <header className="yn-split mx-auto max-w-page flex-wrap gap-2! px-5 pt-5">
        <span className="fact font-serif! font-normal!">
          {app.name}{" "}
          <span lang="ta" className="yn-muted whitespace-nowrap">
            {app.nameInTamil}
          </span>
        </span>
        <span className="-mr-3 flex flex-none items-center laptop:gap-4">
          {!isDemoSignIn() && (
            // A phone has no room for it here, so it sits beside the button below.
            <span className="hidden laptop:inline">
              <ButtonLink look="link" href="/welcome">
                {landing.signIn}
              </ButtonLink>
            </span>
          )}
          <LanguageSelect place="header" />
          <ThemeSwitch />
        </span>
      </header>
      <section className="mx-auto flex max-w-page flex-wrap items-center gap-7 px-5 pt-7 pb-[calc(var(--space-7)*1.5)]">
        <div className="flex min-w-0 flex-[1_1_560px] flex-col items-start gap-5">
          <h1 className="hero">{landing.title}</h1>
          <p className="body yn-muted max-w-[30em]">{landing.introduction}</p>
          <div className="flex flex-wrap items-center gap-5">
            <ButtonLink look="onHeader" href="/welcome">
              {landing.start}
            </ButtonLink>
            <form action={startSampleFamily}>
              <SubmitButton look="link">{sample.tryIt}</SubmitButton>
            </form>
            {!isDemoSignIn() && (
              <span className="laptop:hidden">
                <ButtonLink look="link" href="/welcome">
                  {landing.signIn}
                </ButtonLink>
              </span>
            )}
          </div>
        </div>
        <div className="mx-auto min-w-0 flex-[0_1_300px] laptop:mx-0">
          <PlayableKolam className="yn-kolam yn-kolam--slow block h-auto w-full" />
        </div>
      </section>
    </div>
  );
}
