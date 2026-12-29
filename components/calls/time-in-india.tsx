"use client";

import { useEffect, useState } from "react";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";

const INDIA = "Asia/Kolkata";
const CHECK_MILLISECONDS = 20_000;

/** For someone abroad, who must know if it is a good time to call. In India it shows nothing. */
export function TimeInIndia() {
  const { calls, language } = usePhrases();
  // Only the browser knows where someone is, so this stays empty until the page is open.
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const formatTime = (timeZone?: string, locale = "en-GB") =>
      new Date().toLocaleTimeString(locale, { timeZone, hour: "numeric", minute: "2-digit" });
    const update = () => {
      const isInIndianTime = formatTime() === formatTime(INDIA);
      setTime(isInIndianTime ? null : formatTime(INDIA, `${language}-IN`));
    };
    const firstUpdate = setTimeout(update);
    const timer = setInterval(update, CHECK_MILLISECONDS);

    return () => {
      clearTimeout(firstUpdate);
      clearInterval(timer);
    };
  }, [language]);

  return time && <p className="body yn-muted">{fill(calls.timeInIndia, { time })}</p>;
}
