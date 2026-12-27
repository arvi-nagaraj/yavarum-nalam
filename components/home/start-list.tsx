"use client";

import Link from "next/link";
import { useTransition } from "react";
import { markQuestion } from "@/components/ask/question-from-home";
import { InviteList } from "@/components/family/invite-list";
import { AddPaper } from "@/components/papers/add-paper";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { usePhrases } from "@/hooks/use-phrases";
import { closeStartList } from "@/server/home/start-actions";
import type { FamilyMember } from "@/server/family/get-family";
import type { StartStep, StartStepName } from "@/server/home/list-start-steps";

type StartListProps = {
  steps: StartStep[];
  myId: string;
  /** About a prescription the family has saved. Without one, Ask opens empty. */
  question: string | null;
  /** Already added and read, so checking it is what finishes that step. */
  paperToCheck: string | null;
  others: FamilyMember[];
};

/** What to do first. Only the next step is open, so there is one thing to decide. */
export function StartList({ steps, ...props }: StartListProps) {
  const { start } = usePhrases();
  const [isClosing, startClosing] = useTransition();
  const nextStep = steps.find(({ isDone }) => !isDone);

  return (
    <section>
      <div className="yn-split">
        <h1 className="title">{start.title}</h1>
        <IconButton
          icon="close"
          look="plain"
          isTipOnLeft
          label={start.close}
          disabled={isClosing}
          onClick={() => startClosing(closeStartList)}
        />
      </div>
      <ol>
        {steps.map((step) => (
          <li key={step.name} className="border-b border-line last:border-b-0">
            {step === nextStep ? (
              <NextStep name={step.name} {...props} />
            ) : (
              <OtherStep step={step} myId={props.myId} />
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

function OtherStep({ step, myId }: { step: StartStep; myId: string }) {
  const { start } = usePhrases();
  const stepNames = useStepNames();
  const { name, isDone } = step;

  if (isDone) {
    return (
      <p className="flex min-h-tap-main items-center gap-4">
        <span className="flex size-[28px] flex-none items-center justify-center rounded-pill bg-action text-on-action">
          <Icon name="done" size={18} />
        </span>
        <span className="body yn-muted">{stepNames[name]}</span>
        <span className="sr-only">{start.done}</span>
      </p>
    );
  }

  return (
    <Link
      href={getStepPath(name, myId)}
      className="flex min-h-tap-main items-center gap-4 text-ink no-underline"
    >
      <span className="size-[28px] flex-none rounded-pill border-2 border-control-line" />
      <span className="body flex-1">{stepNames[name]}</span>
      <span className="text-action">
        <Icon name="open" size={20} />
      </span>
    </Link>
  );
}

type NextStepProps = { name: StartStepName } & Omit<StartListProps, "steps">;

function NextStep({ name, ...props }: NextStepProps) {
  const stepNames = useStepNames();

  return (
    <div aria-current="step" className="flex flex-col gap-2 pb-5">
      <div className="flex min-h-tap-main items-center gap-4">
        <span className="size-[28px] flex-none rounded-pill border-8 border-action" />
        <h2 className="fact">{stepNames[name]}</h2>
      </div>
      <div className="w-full max-w-phone-width pl-[44px]">
        <StepButton name={name} {...props} />
      </div>
    </div>
  );
}

function StepButton({ name, myId, question, paperToCheck, others }: NextStepProps) {
  const { ask, family, start } = usePhrases();

  switch (name) {
    case "paper":
      return paperToCheck ? (
        <ButtonLink icon="done" href={`/records/${paperToCheck}/check`}>
          {start.checkNow}
        </ButtonLink>
      ) : (
        <AddPaper personId={myId} />
      );
    case "ask":
      return question ? (
        <ButtonLink
          icon="ask"
          href={{ pathname: "/ask", query: { question } }}
          onClick={() => markQuestion(question)}
        >
          {question}
        </ButtonLink>
      ) : (
        <ButtonLink icon="ask" href="/ask">
          {ask.send}
        </ButtonLink>
      );
    case "invite":
      return <InviteList people={others} />;
    case "family":
    case "joined":
      return (
        <ButtonLink icon="addPerson" href={getStepPath(name, myId)}>
          {family.addMember}
        </ButtonLink>
      );
  }
}

function getStepPath(name: StartStepName, myId: string) {
  return {
    family: "/setup?add=yes",
    joined: "/home",
    paper: `/people/${myId}/records`,
    ask: "/ask",
    invite: "/home#invites",
  }[name];
}

function useStepNames(): Record<StartStepName, string> {
  const { ask, start } = usePhrases();
  return { ...start.steps, ask: ask.title };
}
