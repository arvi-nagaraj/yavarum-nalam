import { AskDemo } from "@/components/landing/ask-demo";
import { CallExample } from "@/components/landing/call-example";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHero } from "@/components/landing/landing-hero";
import { getPhrases } from "@/server/language/get-phrases";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const { app, search } = await getPhrases();

  return {
    title: { absolute: `${app.name}: ${search.landingTitle}` },
    alternates: { canonical: "/" },
  };
}

export default async function LandingPage() {
  const { landing } = await getPhrases();
  return (
    <>
      <main>
        <LandingHero />
        <div className="mx-auto flex max-w-page flex-col gap-[calc(var(--space-7)*1.5)] px-5 py-[calc(var(--space-7)*1.5)] laptop:gap-[calc(var(--space-7)*2.5)] laptop:px-7 laptop:py-[calc(var(--space-7)*2.5)]">
          <section className="flex flex-col gap-5 laptop:grid laptop:grid-cols-2 laptop:items-center laptop:gap-x-[calc(var(--space-7)*2)]">
            <div className="flex max-w-[400px] flex-col gap-2">
              <h2 className="title">{landing.callTitle}</h2>
              <p className="body yn-muted">{landing.callText}</p>
            </div>
            <CallExample />
          </section>
          <section className="flex flex-col gap-5 laptop:grid laptop:grid-cols-2 laptop:items-center laptop:gap-x-[calc(var(--space-7)*2)]">
            <div className="flex max-w-[400px] flex-col gap-2">
              <h2 className="title">{landing.askTitle}</h2>
              <p className="body yn-muted">{landing.askText}</p>
            </div>
            <AskDemo />
          </section>
        </div>
      </main>
      <LandingFooter />
    </>
  );
}
