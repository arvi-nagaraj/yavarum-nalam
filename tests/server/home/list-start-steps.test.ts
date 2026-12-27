import { describe, expect, it } from "vitest";
import { listStartSteps } from "@/server/home/list-start-steps";
import { createFamily } from "@/tests/server/ask/family-records";

const NOTHING_DONE = { hasSavedPaper: false, hasAsked: false };

function findOpenSteps(family: ReturnType<typeof createFamily>, progress = NOTHING_DONE) {
  return listStartSteps({ ...family, ...progress })
    .filter(({ isDone }) => !isDone)
    .map(({ name }) => name);
}

describe("listStartSteps", () => {
  it("starts with a prescription once the family is added", () => {
    const family = createFamily();
    const { me, people } = family;
    const nobodyJoined = people.map((person) => ({ ...person, hasJoined: person.isMe }));

    expect(findOpenSteps({ ...family, people: nobodyJoined })).toEqual(["paper", "ask", "invite"]);
    expect(findOpenSteps({ ...family, people: [me] })[0]).toBe("family");
  });

  it("leaves out what only the admin does for someone who joined", () => {
    expect(findOpenSteps(createFamily("Arjun"))).toEqual(["ask"]);
  });

  it("has nothing left when everything is done", () => {
    const allDone = { hasSavedPaper: true, hasAsked: true };
    expect(findOpenSteps(createFamily(), allDone)).toEqual([]);
  });
});
