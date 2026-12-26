import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { findEmergencyNumbers, LISTED_STATES } from "@/shared/emergency";

const directoryRows = readFileSync("docs/emergency-numbers.md", "utf8")
  .split("\n")
  .map((line) => line.split("|").map((cell) => cell.trim()));

function isVerified(stateName: string, phoneNumber: string, source: string) {
  return directoryRows.some((cells) => {
    const [, state, , numbers = "", , , sources = "", status = ""] = cells;

    return (
      state === stateName &&
      numbers.match(/\d+/g)?.includes(phoneNumber) &&
      sources.includes(source) &&
      status.startsWith("Verified")
    );
  });
}

describe("emergency numbers", () => {
  it.each(LISTED_STATES)("shows only verified numbers for $name", ({ code, name }) => {
    const [anyEmergency, ...stateNumbers] = findEmergencyNumbers(code).numbers;
    const directoryName = name.replace(", Leh district", "");

    expect(anyEmergency?.phoneNumber).toBe("112");
    expect(stateNumbers.length).toBeGreaterThan(0);

    for (const { phoneNumber, source } of stateNumbers) {
      expect(isVerified(directoryName, phoneNumber, source), phoneNumber).toBe(true);
    }
  });

  it.each(["CG", "GJ", "JK", "LD", "MN", "NL", "SK", "WB", undefined])(
    "shows only 112 when nothing is verified: %s",
    (code) => {
      const { hasOwnNumbers, numbers } = findEmergencyNumbers(code);

      expect(hasOwnNumbers).toBe(false);
      expect(numbers.map(({ phoneNumber }) => phoneNumber)).toEqual(["112"]);
    },
  );
});
