import { LanguageSelect } from "@/components/language/language-select";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { PlayableKolam } from "@/components/ui/playable-kolam";
import { ThemeSwitch } from "@/components/ui/theme-switch";
import { SubmitButton } from "@/components/ui/submit-button";
import { isDemoSignIn } from "@/server/config";
import { startSampleFamily } from "@/server/family/start-sample-family";
import { getPhrases } from "@/server/language/get-phrases";

export async function LandingHero() {
  const { landing, sample } = await getPhrases();
  return (
    <div>
      <header className="yn-split mx-auto max-w-page gap-2! px-5 pt-5 laptop:px-7 laptop:pt-6">
        <Logo />
        <span className="-mr-3 flex flex-none items-center text-ink-muted laptop:gap-3">
          {!isDemoSignIn() && (
            // A phone has no room for it here, so it sits beside the button below.
            <span className="hidden laptop:inline">
              <ButtonLink look="quiet" href="/welcome">
                {landing.signIn}
              </ButtonLink>
            </span>
          )}
          <LanguageSelect place="header" />
          <ThemeSwitch />
        </span>
      </header>
      <section className="mx-auto flex max-w-page flex-col gap-7 px-5 pt-7 laptop:flex-row laptop:items-center laptop:justify-between laptop:px-7 laptop:pt-[calc(var(--space-7)*1.5)]">
        <div className="flex min-w-0 max-w-[480px] flex-col items-start gap-4">
          <h1 className="hero">{landing.title}</h1>
          <p className="body yn-muted">{landing.introduction}</p>
          <div className="flex flex-wrap items-center gap-x-5 pt-3">
            <ButtonLink href="/welcome">{landing.start}</ButtonLink>
            <form action={startSampleFamily}>
              <SubmitButton look="quiet">{sample.tryIt}</SubmitButton>
            </form>
            {!isDemoSignIn() && (
              <span className="laptop:hidden">
                <ButtonLink look="quiet" href="/welcome">
                  {landing.signIn}
                </ButtonLink>
              </span>
            )}
          </div>
        </div>
        <div className="mx-auto w-[232px] flex-none text-action opacity-65 laptop:mx-0 laptop:w-[340px]">
          <PlayableKolam className="yn-kolam yn-kolam--slow block h-auto w-full" />
        </div>
      </section>
    </div>
  );
}
