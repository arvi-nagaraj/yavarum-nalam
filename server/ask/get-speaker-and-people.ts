// Turns the signed-in person's family into the shape that finds who a question is about.

import type { Family, FamilyMember } from "@/server/family/get-family";
import type { Person } from "@/server/db/types";

export type AskPerson = Person & { id: string };

export function getSpeakerAndPeople({ me, people }: Family) {
  const others = people.filter((member) => !member.isMe);
  const speaker: AskPerson = {
    ...createPerson(me),
    callsThem: Object.fromEntries(
      others
        .filter((member) => member.name !== member.familyName)
        .map((member) => [member.familyName, member.name]),
    ),
    relations: Object.fromEntries(
      others.map((member) => [member.familyName, member.relation ?? undefined]),
    ),
  };

  return {
    speaker,
    people: people.map((member) => (member.isMe ? speaker : createPerson(member))),
  };
}

function createPerson(member: FamilyMember): AskPerson {
  return {
    id: member.id,
    name: member.familyName,
    fullName: member.fullName ?? "",
    role: member.isAdmin ? "admin" : "member",
    state: member.state ?? undefined,
  };
}
