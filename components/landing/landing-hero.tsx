import { SIGN_IN_FORM_ID } from "@/components/landing/sign-in-form";
import { Button } from "@/components/ui/button";
import { Kolam } from "@/components/ui/kolam";
import { isDemoSignIn } from "@/server/config";
import { phrases } from "@/shared/phrases/en";
import type { ReactNode } from "react";

const { app, landing } = phrases;

export function LandingHero({ children }: { children: ReactNode }) {
  return (
    <div className="yn-green">
      <header className="yn-split mx-auto max-w-page px-5 pt-5">
        <span className="fact font-serif! font-normal!">
          {app.name}{" "}
          <span lang="ta" className="yn-muted whitespace-nowrap">
            {app.nameInTamil}
          </span>
        </span>
        {!isDemoSignIn() && (
          <span className="flex-none">
            <Button type="submit" form={SIGN_IN_FORM_ID} look="link">
              {landing.signIn}
            </Button>
          </span>
        )}
      </header>
      <section className="mx-auto flex max-w-page flex-wrap items-center gap-7 px-5 pt-7 pb-[calc(var(--space-7)*1.5)]">
        <div className="flex min-w-0 flex-[1_1_560px] flex-col items-start gap-5">
          <h1 className="hero">{landing.title}</h1>
          <p className="body yn-muted max-w-[30em]">{landing.introduction}</p>
          {children}
        </div>
        <div className="min-w-0 flex-[0_1_300px]">
          <Kolam className="yn-kolam yn-kolam--slow block h-auto w-full" />
        </div>
      </section>
    </div>
  );
}
