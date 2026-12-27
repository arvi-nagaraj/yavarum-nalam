"use client";

import { useState } from "react";
import { addToList, createNewPerson, type NewPerson } from "@/components/family/new-person";
import { ReviewPeople } from "@/components/family/review-people";
import { Message } from "@/components/ui/message";
import { MiddleBlock } from "@/components/ui/middle-block";
import { VoiceRecorder } from "@/components/voice/voice-recorder";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import { familyDraftSchema } from "@/shared/schemas/family";
import { sendToApi } from "@/shared/send-to-api";

type Step = "talking" | "making" | "reviewing";

/**
 * Talk about the family, or type. Both end at the same list to check. Adding someone later starts at
 * the list, because one more person is quick to type.
 */
export function AddPeople({ isAddingMore = false }: { isAddingMore?: boolean }) {
  const { family, setup, voice } = usePhrases();
  const [step, setStep] = useState<Step>(isAddingMore ? "reviewing" : "talking");
  const [people, setPeople] = useState<NewPerson[]>(() =>
    isAddingMore ? [createNewPerson()] : [],
  );
  const [heardText, setHeardText] = useState("");
  const [notice, setNotice] = useState("");

  function review(nextPeople: NewPerson[]) {
    setPeople(nextPeople.length > 0 ? nextPeople : [createNewPerson()]);
    setStep("reviewing");
  }

  async function makeList(text: string) {
    setHeardText(text);
    setNotice("");
    setStep("making");
    const result = await sendToApi("/api/family/draft", { text }, familyDraftSchema);

    // Their words stay on screen, so nobody has to remember what they said.
    if (!("data" in result)) {
      setNotice(setup.notRead);
      review(people);
      return;
    }

    if (result.data.people.length === 0) {
      setNotice(setup.nobodyFound);
    }

    review(addToList(people, result.data.people));
  }

  function typeInstead() {
    setHeardText("");
    setNotice("");
    review(people);
  }

  if (step === "talking") {
    return (
      <MiddleBlock>
        <div className="flex flex-col gap-4 laptop:pb-5 laptop:text-center">
          <h1 className="title">{setup.talkTitle}</h1>
          <p className="body yn-muted">{setup.talkExample}</p>
        </div>
        {/* The room above is for the sound bars, so they never cover the example. */}
        <div className="mt-auto pt-[calc(var(--space-7)*1.5)] laptop:pt-7">
          <VoiceRecorder onHeard={(text) => void makeList(text)} onTypeInstead={typeInstead} />
        </div>
      </MiddleBlock>
    );
  }

  return (
    <>
      <h1 className="title">
        {heardText ? setup.reviewTitle : isAddingMore ? family.addMember : setup.typeTitle}
      </h1>
      {heardText && <p className="body yn-muted">{fill(voice.quote, { text: heardText })}</p>}
      {step === "making" ? (
        <Message isWaiting title={setup.making} />
      ) : (
        <>
          {notice && (
            <p role="alert" className="body-strong">
              {notice}
            </p>
          )}
          <ReviewPeople people={people} onChange={setPeople} onSayMore={() => setStep("talking")} />
        </>
      )}
    </>
  );
}
