"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { findEmergencyNumbers, LISTED_STATES } from "@/shared/emergency";
import { phrases } from "@/shared/phrases/en";

const { answers, emergency: words } = phrases;

/** 112 works everywhere, so it shows before anyone chooses a state, and without JavaScript. */
export function EmergencyNumbers() {
  const [stateCode, setStateCode] = useState("");
  const { stateName, numbers } = findEmergencyNumbers(stateCode);

  return (
    <>
      <label className="yn-field body">
        {words.whichState}
        <select
          className="body-strong"
          value={stateCode}
          onChange={(event) => setStateCode(event.target.value)}
        >
          <option value="">{words.otherState}</option>
          {LISTED_STATES.map(({ code, name }) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div aria-live="polite">
        <ul>
          {numbers.map(({ service, phoneNumber }) => (
            <li key={phoneNumber} className="yn-row">
              <span className="flex! items-center gap-3">
                <span className="number yn-number">{phoneNumber}</span>
                <span className="body-strong">{words[service]}</span>
              </span>
              <a
                href={`tel:${phoneNumber}`}
                className="yn-btn yn-btn--compact body-strong"
                aria-label={words.callNumber(phoneNumber)}
              >
                <Icon name="call" size={22} />
                {words.call}
              </a>
            </li>
          ))}
        </ul>
        {!stateName && <p className="body yn-muted">{answers.emergencyTextNoState}</p>}
      </div>
    </>
  );
}
