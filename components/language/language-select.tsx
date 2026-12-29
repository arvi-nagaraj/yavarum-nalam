"use client";

import { useId, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { usePhrases } from "@/hooks/use-phrases";
import { changeLanguage } from "@/server/language/language-actions";
import { languageDetails, LANGUAGES } from "@/shared/languages";

/** "header" is the small one on the landing page. */
export function LanguageSelect({ place }: { place: "header" | "settings" }) {
  const { language, settings, welcome } = usePhrases();
  const selectId = useId();
  const [isChanging, startChanging] = useTransition();

  function change(newLanguage: string) {
    startChanging(async () => {
      await changeLanguage(newLanguage);
      // Every word on the page changes, so the page is opened again.
      window.location.reload();
    });
  }

  const selectProps = {
    value: language,
    disabled: isChanging,
    onChange: (event: { target: { value: string } }) => change(event.target.value),
    children: LANGUAGES.map((choice) => (
      <option key={choice} value={choice} lang={choice}>
        {languageDetails[choice].name}
        {languageDetails[choice].isBeta && `, ${welcome.beta}`}
      </option>
    )),
  };

  return place === "settings" ? (
    <div className="yn-split flex-wrap border-b border-line py-2">
      <label htmlFor={selectId} className="body-strong">
        {settings.language}
      </label>
      <span className="yn-field flex-none">
        <select id={selectId} className="body" {...selectProps} />
      </span>
    </div>
  ) : (
    <span className="relative inline-flex items-center">
      <select
        aria-label={settings.language}
        className="body field-sizing-content min-h-(--tap-min) cursor-pointer appearance-none rounded-md border-0 bg-transparent pr-5 pl-2 text-ink-muted"
        {...selectProps}
      />
      {/* The browser's own arrow sits too close to the edge. */}
      <span className="pointer-events-none absolute right-0 rotate-90 text-ink-muted">
        <Icon name="open" size={16} />
      </span>
    </span>
  );
}
