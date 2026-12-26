import { LanguageSelect } from "@/components/language/language-select";
import { ButtonLink } from "@/components/ui/button";
import { Kolam } from "@/components/ui/kolam";
import { isDemoSignIn } from "@/server/config";
import { getPhrases } from "@/server/language/get-phrases";

export async function LandingHero() {
  const { app, landing } = await getPhrases();
  return (
    <div className="yn-green">
      <header className="yn-split mx-auto max-w-page px-5 pt-5">
        <span className="fact font-serif! font-normal!">
          {app.name}{" "}
          <span lang="ta" className="yn-muted whitespace-nowrap">
            {app.nameInTamil}
          </span>
        </span>
        <span className="flex flex-none items-center gap-4">
          {!isDemoSignIn() && (
            // On a phone the button below leads to the same place, and there is no room for both.
            <span className="hidden laptop:inline">
              <ButtonLink look="link" href="/welcome">
                {landing.signIn}
              </ButtonLink>
            </span>
          )}
          <LanguageSelect place="header" />
        </span>
      </header>
      <section className="mx-auto flex max-w-page flex-wrap items-center gap-7 px-5 pt-7 pb-[calc(var(--space-7)*1.5)]">
        <div className="flex min-w-0 flex-[1_1_560px] flex-col items-start gap-5">
          <h1 className="hero">{landing.title}</h1>
          <p className="body yn-muted max-w-[30em]">{landing.introduction}</p>
          <ButtonLink look="onHeader" href="/welcome">
            {landing.start}
          </ButtonLink>
        </div>
        <div className="min-w-0 flex-[0_1_300px]">
          <Kolam className="yn-kolam yn-kolam--slow block h-auto w-full" />
        </div>
      </section>
    </div>
  );
}
