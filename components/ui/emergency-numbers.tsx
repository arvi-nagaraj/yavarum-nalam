"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { SelectField } from "@/components/ui/select-field";
import { findEmergencyNumbers, LISTED_STATES } from "@/shared/emergency";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";

/** 112 works everywhere, so it shows before anyone chooses a state, and without JavaScript. */
export function EmergencyNumbers() {
  const { answers, check, emergency: words } = usePhrases();
  const [stateCode, setStateCode] = useState("");
  const [anyEmergency, ...stateNumbers] = findEmergencyNumbers(stateCode).numbers;

  return (
    <div className="grid gap-4 laptop:grid-cols-2 laptop:gap-5">
      {anyEmergency && (
        <section className="flex flex-col gap-5 rounded-lg bg-surface-tint p-5 laptop:p-6">
          <div>
            <h2 className="body-strong">{words.anyEmergency}</h2>
            <p className="hero">{anyEmergency.phoneNumber}</p>
            <p className="body">{answers.emergencyTextNoState}</p>
          </div>
          <a href={`tel:${anyEmergency.phoneNumber}`} className="yn-btn yn-btn--wide body-strong">
            <Icon name="call" size={22} />
            {fill(words.callNumber, { phoneNumber: anyEmergency.phoneNumber })}
          </a>
        </section>
      )}
      <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface-raised p-5 laptop:p-6">
        <SelectField
          label={words.whichState}
          value={stateCode}
          onChange={(event) => setStateCode(event.target.value)}
        >
          <option value="" disabled>
            {check.choose}
          </option>
          {LISTED_STATES.map(({ code }) => (
            <option key={code} value={code}>
              {words.states[code]}
            </option>
          ))}
        </SelectField>
        <div aria-live="polite">
          {stateNumbers.length === 0 && <p className="body yn-muted">{words.notListed}</p>}
          <ul>
            {stateNumbers.map(({ service, phoneNumber }) => (
              <li key={phoneNumber} className="yn-row">
                <span>
                  <span className="body-strong">{words[service]}</span>
                  <span className="number">{phoneNumber}</span>
                </span>
                {/* Only a number that sends help gets the filled button. */}
                <a
                  href={`tel:${phoneNumber}`}
                  className={`yn-btn body-strong flex-none ${service === "healthAdvice" ? "yn-btn--secondary" : ""}`}
                  aria-label={fill(words.callNumber, { phoneNumber })}
                >
                  <Icon name="call" size={22} />
                  {words.call}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
