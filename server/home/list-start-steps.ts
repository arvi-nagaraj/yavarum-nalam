// Works out what a new person has done and what comes next. A step is done when it really happened,
// such as a saved prescription, and not because someone tapped it.

import type { FamilyMember } from "@/server/family/get-family";

export type StartStepName = "family" | "joined" | "paper" | "ask" | "call" | "invite";
export type StartStep = { name: StartStepName; isDone: boolean };

type Progress = {
  me: FamilyMember;
  people: FamilyMember[];
  hasSavedPaper: boolean;
  hasAsked: boolean;
  /** They chose how often to call someone, or paused every reminder. */
  hasChosenCalls: boolean;
};

export function listStartSteps(progress: Progress): StartStep[] {
  const { me, people, hasSavedPaper, hasAsked, hasChosenCalls } = progress;
  const others = people.filter(({ isMe }) => !isMe);
  const ask: StartStep = { name: "ask", isDone: hasAsked };
  const call: StartStep = { name: "call", isDone: hasChosenCalls };

  if (!me.isAdmin) {
    return [{ name: "joined", isDone: true }, ask, call];
  }

  return [
    { name: "family", isDone: others.length > 0 },
    { name: "paper", isDone: hasSavedPaper },
    ask,
    call,
    {
      name: "invite",
      isDone: others.some(({ hasJoined, hasLiveInvite }) => hasJoined || hasLiveInvite),
    },
  ];
}
