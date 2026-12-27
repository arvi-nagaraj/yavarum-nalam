import { describe, expect, it } from "vitest";
import { listStartSteps } from "@/server/home/list-start-steps";
import { createFamily } from "@/tests/server/ask/family-records";

const NOTHING_DONE = { hasSavedPaper: false, hasAsked: false, hasChosenCalls: false };

function findOpenSteps(family: ReturnType<typeof createFamily>, progress = NOTHING_DONE) {
  return listStartSteps({ ...family, ...progress })
    .filter(({ isDone }) => !isDone)
    .map(({ name }) => name);
}

describe("listStartSteps", () => {
  it("starts with a prescription once the family is added", () => {
    const { me, people } = createFamily();
    const nobodyJoined = people.map((person) => ({ ...person, hasJoined: person.isMe }));

    expect(findOpenSteps({ me, people: nobodyJoined })).toEqual(["paper", "ask", "call", "invite"]);
    expect(findOpenSteps({ me, people: [me] })[0]).toBe("family");
  });

  it("leaves out what only the admin does for someone who joined", () => {
    expect(findOpenSteps(createFamily("Arjun"))).toEqual(["ask", "call"]);
  });

  it("has nothing left when everything is done", () => {
    const allDone = { hasSavedPaper: true, hasAsked: true, hasChosenCalls: true };
    expect(findOpenSteps(createFamily(), allDone)).toEqual([]);
  });
});
