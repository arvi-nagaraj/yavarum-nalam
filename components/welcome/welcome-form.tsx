"use client";

import { useId, useState } from "react";
import { Choice } from "@/components/ui/choice";
import { SubmitButton } from "@/components/ui/submit-button";
import { TwoSides } from "@/components/ui/two-sides";
import { languageDetails, LANGUAGES, languageSchema, type Language } from "@/shared/languages";

export type WelcomeWords = {
  question: string;
  beta: string;
  changeLater: string;
  button: string;
  problem: string | null;
};

type WelcomeFormProps = {
  /** In every language, so the screen changes the moment someone taps one. */
  words: Record<Language, WelcomeWords>;
  startLanguage: Language;
  /** Saves the language, then goes on. */
  action: (form: FormData) => Promise<void>;
  next?: string;
  /** The page is green on Welcome, and light on an invite. */
  buttonLook?: "onHeader" | "main";
};

export function WelcomeForm({
  words,
  startLanguage,
  action,
  next,
  buttonLook = "onHeader",
}: WelcomeFormProps) {
  const questionId = useId();
  const [language, setLanguage] = useState(startLanguage);
  const { question, beta, changeLater, button, problem } = words[language];

  function choose(value: string) {
    const chosen = languageSchema.parse(value);
    setLanguage(chosen);
    // Only a welcome. Without sound, the words still say it.
    void new Audio(`/greetings/${chosen}.mp3`).play().catch(() => {});
  }

  return (
    <form action={action} lang={language} className="flex flex-1 flex-col gap-4">
      <TwoSides
        about={
          <>
            {problem && (
              <p role="alert" className="body-strong">
                {problem}
              </p>
            )}
            <h1 id={questionId} className="title">
              {question}
            </h1>
          </>
        }
      >
        <fieldset aria-labelledby={questionId} className="m-0 border-0 p-0">
          {LANGUAGES.map((choice) => {
            const { greeting, name, isBeta } = languageDetails[choice];

            return (
              <Choice
                key={choice}
                name="language"
                value={choice}
                checked={choice === language}
                onChange={(event) => choose(event.target.value)}
              >
                <span className="flex flex-col py-5">
                  <span className="title" lang={choice}>
                    {greeting}
                  </span>
                  <span className="small yn-muted" lang={choice}>
                    {name}
                    {isBeta && `, ${beta}`}
                  </span>
                </span>
              </Choice>
            );
          })}
        </fieldset>
        {next && <input type="hidden" name="next" value={next} />}
        <div className="yn-foot">
          <SubmitButton look={buttonLook} isWide>
            {button}
          </SubmitButton>
          <p className="small yn-muted yn-center">{changeLater}</p>
        </div>
      </TwoSides>
    </form>
  );
}
