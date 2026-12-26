import { describe, expect, it } from "vitest";
import { isUsable } from "@/server/home/ready-questions";

describe("a question for Home", () => {
  const check = (text: string, name = "Vitamin B12") =>
    isUsable({ person: "P1", item: "T1", text }, { name });

  it("is used when it names the saved item and has a place for the person", () => {
    expect(check("What was {name}'s last Vitamin B12 result?")).toBe(true);
  });

  it.each([
    "What was {name}'s last TSH result?",
    "What was the last Vitamin B12 result?",
    "Does {name} know {name}'s Vitamin B12?",
    "Is 500 mg of Vitamin B12 right for {name}?",
    "{name} takes Vitamin B12.",
    `What was {name}'s Vitamin B12 ${"very ".repeat(40)}long ago?`,
  ])("is dropped: %s", (text) => {
    expect(check(text)).toBe(false);
  });
});
