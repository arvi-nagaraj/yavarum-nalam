import { AskDemo } from "@/components/landing/ask-demo";
import { CallExample } from "@/components/landing/call-example";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingPart } from "@/components/landing/landing-part";
import { PlayOnce } from "@/components/landing/play-once";
import { VisitCardExample } from "@/components/landing/visit-card-example";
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
          <LandingPart title={landing.callTitle} text={landing.callText}>
            <PlayOnce>
              <CallExample />
            </PlayOnce>
          </LandingPart>
          <LandingPart title={landing.askTitle} text={landing.askText}>
            <AskDemo />
          </LandingPart>
          <LandingPart title={landing.cardTitle} text={landing.cardText}>
            <PlayOnce>
              <VisitCardExample />
            </PlayOnce>
          </LandingPart>
        </div>
      </main>
      <LandingFooter />
    </>
  );
}
