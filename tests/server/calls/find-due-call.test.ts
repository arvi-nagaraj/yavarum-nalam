import { describe, expect, it } from "vitest";
import { findDueCall, type CallChoice } from "@/server/calls/find-due-call";

const TODAY = "2026-12-26";
const choose = (personId: string, everyDays: number | null, snoozedUntil: string | null = null) =>
  ({ personId, everyDays, snoozedUntil }) satisfies CallChoice;
const call = (personId: string, calledOn: string) => ({ personId, calledOn });

describe("the call that is due", () => {
  it("comes on the chosen day, and not before", () => {
    const choices = [choose("paati", 5)];

    expect(findDueCall(choices, [call("paati", "2026-12-22")], TODAY)).toBeNull();
    expect(findDueCall(choices, [call("paati", "2026-12-21")], TODAY)).toEqual({
      personId: "paati",
      daysSince: 5,
    });
  });

  it("is due at once for someone never called, and never for “Never”", () => {
    expect(findDueCall([choose("appa", null), choose("paati", 7)], [], TODAY)).toEqual({
      personId: "paati",
      daysSince: null,
    });
    expect(findDueCall([choose("appa", null)], [], TODAY)).toBeNull();
  });

  it("is the one that has waited longest", () => {
    const calls = [call("appa", "2026-12-20"), call("paati", "2026-12-10")];

    expect(findDueCall([choose("appa", 2), choose("paati", 7)], calls, TODAY)?.personId).toBe(
      "paati",
    );
  });

  it("asks once a day, and waits until tomorrow when told to", () => {
    const both = [choose("appa", 2), choose("paati", 2)];

    expect(findDueCall(both, [call("appa", TODAY)], TODAY)).toBeNull();
    expect(
      findDueCall([choose("appa", 2, "2026-12-27"), choose("paati", 2)], [], TODAY),
    ).toBeNull();
    expect(findDueCall([choose("appa", 2, TODAY)], [], TODAY)?.personId).toBe("appa");
  });
});
