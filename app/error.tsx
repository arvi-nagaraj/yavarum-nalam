"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { phrases } from "@/shared/phrases/en";

const { states } = phrases;

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="p-5 laptop:p-7">
      <Message isPageTitle title={states.errorTitle} text={states.errorText}>
        <Button onClick={retry}>{states.tryAgain}</Button>
        <ButtonLink look="link" href="/home">
          {states.goHome}
        </ButtonLink>
      </Message>
    </main>
  );
}
