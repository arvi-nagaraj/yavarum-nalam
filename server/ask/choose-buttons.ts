// The one next step under an answer. The kind of question decides it, and phone numbers come only
// from what the family saved.

import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { getPersonDoctors } from "@/server/doctors/get-person-doctors";
import { checkRead } from "@/server/papers/get-papers";
import { ANSWER_KINDS, type AnswerKindName } from "@/server/sarvam/answer-kinds";
import type { FamilyMember } from "@/server/family/get-family";
import type { AnswerFacts } from "@/server/sarvam/request-answer";
import type { AnswerButton } from "@/shared/schemas/ask";

const phoneSchema = z.array(z.object({ phone: z.string().nullable() }));

export async function chooseButtons(
  kind: AnswerKindName,
  about: FamilyMember | null,
  chosen: AnswerFacts,
): Promise<AnswerButton[]> {
  const { button }: { button: string | null } = ANSWER_KINDS[kind];

  if (button === "set_reminder" || button === "change_language") {
    return [{ kind: button }];
  }

  if (!about) {
    return [];
  }

  if (button === "add_document" || (button === "note_a_call" && !about.isMe)) {
    return [{ kind: button, personId: about.id, name: about.name }];
  }

  if (button === "call_person" && !about.isMe) {
    return listCall(about.name, await findPersonPhone(about.id));
  }

  if (button === "call_doctor") {
    const doctor = await findDoctor(about.id, chosen);
    const calls = doctor ? listCall(doctor.name, doctor.phone) : [];

    return kind === "unwell" ? [...calls, { kind: "emergency_numbers" }] : calls;
  }

  return [];
}

function listCall(name: string, phone: string | null): AnswerButton[] {
  return phone ? [{ kind: "call", name, phone }] : [];
}

/** The doctor of the medicine the answer is about, or else the one seen last. */
async function findDoctor(personId: string, { people }: AnswerFacts) {
  const doctors = await getPersonDoctors(personId);
  const names = new Set(people.flatMap(({ medicines }) => medicines.map(({ doctor }) => doctor)));

  return doctors.find(({ name }) => names.has(name)) ?? doctors.at(0);
}

async function findPersonPhone(personId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("people").select("phone").eq("id", personId);

  return phoneSchema.parse(checkRead(data, error)).at(0)?.phone ?? null;
}
