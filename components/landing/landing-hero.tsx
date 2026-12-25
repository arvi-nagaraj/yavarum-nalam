import { ButtonLink } from "@/components/ui/button";
import { Kolam } from "@/components/ui/kolam";
import { phrases } from "@/shared/phrases/en";

const { app, landing } = phrases;

export function LandingHero() {
  return (
    <div className="yn-green">
      <header className="yn-split mx-auto max-w-page px-5 pt-5">
        <span className="voice">
          {app.name}{" "}
          <span lang="ta" className="yn-muted whitespace-nowrap">
            {app.nameInTamil}
          </span>
        </span>
        <span className="flex-none">
          <ButtonLink look="link" href="/welcome">
            {landing.signIn}
          </ButtonLink>
        </span>
      </header>
      <section className="mx-auto flex max-w-page flex-wrap items-center gap-7 px-5 pt-7 pb-[calc(var(--space-7)*1.5)]">
        <div className="flex min-w-0 flex-[1_1_560px] flex-col items-start gap-5">
          <h1 className="hero">{landing.title}</h1>
          <p className="lead yn-muted max-w-[30em] font-normal!">{landing.introduction}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <ButtonLink look="onHeader" href="/welcome">
              {landing.addFamily}
            </ButtonLink>
            <ButtonLink look="link" href="/home">
              {landing.trySample}
            </ButtonLink>
          </div>
        </div>
        <div className="min-w-0 flex-[0_1_300px]">
          <Kolam className="block h-auto w-full" />
        </div>
      </section>
    </div>
  );
}
