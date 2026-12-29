"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { KolamMark } from "@/components/ui/kolam-mark";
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
    <div className="flex w-full flex-col items-start gap-3">
      <div
        ref={element}
        data-scene={scene}
        className="yn-demo yn-card relative flex w-auto! flex-col gap-5 self-stretch p-5! laptop:p-6!"
      >
        {/* The voice and then the words, in the same place. */}
        <div className="relative">
          <span aria-hidden="true" className="yn-demo-bars absolute top-0 left-0">
            {BAR_HEIGHTS.map((height, index) => (
              <i key={index} style={{ height: `${height}px`, animationDelay: `${index * 90}ms` }} />
            ))}
          </span>
          <div className="yn-demo-question">
            <h3 className="sr-only">{landing.youAsk}</h3>
            <p className="body" lang={exampleLanguage}>
              {landing.exampleQuestion}
            </p>
            {language === "en" && (
              <p className="small yn-muted">{landing.exampleQuestionInEnglish}</p>
            )}
          </div>
        </div>
        <div className="relative">
          <span className="yn-demo-looking absolute inset-0 flex items-center text-action">
            <KolamMark isDrawing={scene === "looking"} size={48} />
          </span>
          <div className="yn-demo-answer flex flex-col gap-4">
            <h3 className="sr-only">{landing.nalamAnswers}</h3>
            <p className="lead" lang={exampleLanguage}>
              {landing.exampleAnswer}
            </p>
            <div>
              <p className="body-strong">{landing.exampleMedicine}</p>
              <p className="small yn-muted">{landing.exampleDetails}</p>
            </div>
          </div>
        </div>
      </div>
      <Button
        icon={isPlaying ? "skip" : "replay"}
        look="quiet"
        onClick={() => setScene(isPlaying ? "answered" : "listening")}
      >
        {isPlaying ? landing.skipToAnswer : landing.playAgain}
      </Button>
    </div>
  );
}
