import { Suspense } from "react";
import { ExampleAnswer } from "@/components/landing/example-answer";
import { LandingHero } from "@/components/landing/landing-hero";
import { SignInForm } from "@/components/landing/sign-in-form";
import { phrases } from "@/shared/phrases/en";

const { landing } = phrases;

export default function LandingPage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <LandingHero>
        <Suspense fallback={<SignInForm />}>
          <SignIn searchParams={searchParams} />
        </Suspense>
      </LandingHero>
      <main className="mx-auto flex max-w-page flex-col gap-[calc(var(--space-7)*2)] px-5 py-[calc(var(--space-7)*2)]">
        <section className="flex flex-wrap items-center gap-7">
          <div className="flex min-w-0 flex-[1_1_400px] flex-col gap-4">
            <h2 className="display">{landing.askTitle}</h2>
            <p className="body yn-muted max-w-[28em]">{landing.askText}</p>
          </div>
          <ExampleAnswer />
        </section>
        <section className="flex flex-col gap-6">
          <h2 className="display">{landing.habitsTitle}</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(400px,100%),1fr))] gap-x-7 gap-y-6">
            {landing.habits.map((habit) => (
              <div key={habit.title} className="flex flex-col gap-2 border-t border-line pt-5">
                <h3 className="title">{habit.title}</h3>
                <p className="body yn-muted max-w-[28em]">{habit.text}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className="small yn-muted mx-auto max-w-page px-5 pt-4 pb-6">{landing.footer}</footer>
    </>
  );
}

async function SignIn({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { problem, next } = await searchParams;

  return <SignInForm problem={problem} next={next} />;
}
