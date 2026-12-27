"use client";

import { useEffect, useRef, useState } from "react";
import { AskButton } from "@/components/ui/ask-button";
import { Icon } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { usePhrases } from "@/hooks/use-phrases";

/** What is on screen, in order, and how long each part stays. */
const SCENES = [
  { name: "listening", milliseconds: 2_800 },
  { name: "heard", milliseconds: 1_600 },
  { name: "looking", milliseconds: 2_200 },
] as const;
const BAR_HEIGHTS = [9, 16, 26, 14, 30, 20, 12, 24, 32, 18, 10, 22, 28, 15, 8];

type Scene = "ready" | (typeof SCENES)[number]["name"] | "answered";

/** Plays a question and its answer once, when someone scrolls to it. */
export function AskDemo() {
  const { landing, language } = usePhrases();
  // English readers see a Tamil question, to show that any of the languages works.
  const exampleLanguage = language === "en" ? "ta" : language;
  const element = useRef<HTMLDivElement>(null);
  // Complete from the start, for anyone without JavaScript or who prefers less motion.
  const [scene, setScene] = useState<Scene>("answered");
  const isPlaying = SCENES.some(({ name }) => name === scene);

  useEffect(() => {
    if (!element.current || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
        }

        setScene(entry.isIntersecting ? "listening" : "ready");
      },
      // The cards already peek into the first screen on a laptop. Wait until they are well inside.
      { rootMargin: "0px 0px -30% 0px" },
    );
    observer.observe(element.current);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const position = SCENES.findIndex(({ name }) => name === scene);

    if (position < 0) {
      return;
    }

    const next = SCENES[position + 1]?.name ?? "answered";
    const timer = setTimeout(() => setScene(next), SCENES[position].milliseconds);

    return () => clearTimeout(timer);
  }, [scene]);

  return (
    <div className="flex flex-col items-start gap-5">
      <div
        ref={element}
        data-scene={scene}
        className="yn-demo grid w-full gap-5 laptop:grid-cols-2"
      >
        <div className="yn-note gap-4! p-5!">
          <h3 className="fact">{landing.youAsk}</h3>
          <div className="flex items-center gap-4">
            <AskButton />
            <span aria-hidden="true" className="yn-demo-bars">
              {BAR_HEIGHTS.map((height, index) => (
                <i
                  key={index}
                  style={{ height: `${height}px`, animationDelay: `${index * 90}ms` }}
                />
              ))}
            </span>
          </div>
          <div className="yn-demo-question">
            <p className="body-strong" lang={exampleLanguage}>
              {landing.exampleQuestion}
            </p>
            {language === "en" && (
              <p className="small yn-muted">{landing.exampleQuestionInEnglish}</p>
            )}
          </div>
        </div>
        <div className="yn-note relative gap-4! p-5!">
          <h3 className="fact">{landing.nalamAnswers}</h3>
          <span className="yn-demo-looking absolute inset-0 grid place-items-center">
            <KolamMark isDrawing={scene === "looking"} size={56} />
          </span>
          <div className="yn-demo-answer flex flex-col gap-4">
            <p className="title" lang={exampleLanguage}>
              {landing.exampleAnswer}
            </p>
            <div>
              <p className="body-strong">{landing.exampleMedicine}</p>
              <p className="body yn-muted">{landing.exampleDetails}</p>
            </div>
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-label={isPlaying ? landing.skipToAnswer : landing.playAgain}
        onClick={() => setScene(isPlaying ? "answered" : "listening")}
        className={ROUND_BUTTON_CLASSES.second}
      >
        <Icon name={isPlaying ? "skip" : "replay"} />
      </button>
    </div>
  );
}
