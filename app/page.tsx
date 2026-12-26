import { Suspense } from "react";
import { AskDemo } from "@/components/landing/ask-demo";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHero } from "@/components/landing/landing-hero";
import { SignInForm } from "@/components/landing/sign-in-form";
import { phrases } from "@/shared/phrases/en";

const { landing } = phrases;

export default function LandingPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <main>
        <LandingHero>
          <Suspense fallback={<SignInForm />}>
            <SignIn searchParams={searchParams} />
          </Suspense>
        </LandingHero>
        <div className="mx-auto flex max-w-page flex-col gap-[calc(var(--space-7)*2)] px-5 py-[calc(var(--space-7)*2)]">
          <section className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <h2 className="title">{landing.askTitle}</h2>
              <p className="body yn-muted">{landing.askText}</p>
            </div>
            <AskDemo />
          </section>
          <section className="flex flex-col gap-6">
            <h2 className="title">{landing.habitsTitle}</h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(400px,100%),1fr))] gap-x-7 gap-y-6">
              {landing.habits.map((habit) => (
                <div key={habit.title} className="flex flex-col gap-2 border-t border-line pt-5">
                  <h3 className="fact">{habit.title}</h3>
                  <p className="body yn-muted max-w-[28em]">{habit.text}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <LandingFooter />
    </>
  );
}

async function SignIn({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { problem, next } = await searchParams;

  return <SignInForm problem={problem} next={next} />;
}
