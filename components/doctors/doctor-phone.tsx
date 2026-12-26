"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { saveDoctorPhone, type DoctorPhoneProblem } from "@/server/doctors/doctor-actions";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";

type DoctorPhoneProps = { doctorId: string; name: string; phone: string | null };

/** Adds a missing number, or changes one that is wrong. */
export function DoctorPhone({ doctorId, name, phone }: DoctorPhoneProps) {
  const { doctors } = usePhrases();
  const [isEditing, setIsEditing] = useState(false);
  const [typedPhone, setTypedPhone] = useState(phone ?? "");
  const [problem, setProblem] = useState<DoctorPhoneProblem | null>(null);
  const [isSaving, startSaving] = useTransition();

  function save() {
    startSaving(async () => {
      const nextProblem = await saveDoctorPhone(doctorId, typedPhone);
      setProblem(nextProblem);
      setIsEditing(nextProblem !== null);
    });
  }

  if (!isEditing) {
    return (
      <div>
        <Button
          look="link"
          aria-label={
            phone ? fill(doctors.changeNumberFor, { name }) : fill(doctors.addNumberFor, { name })
          }
          onClick={() => setIsEditing(true)}
        >
          {phone ? doctors.changeNumber : doctors.addNumber}
        </Button>
      </div>
    );
  }

  return (
    <form action={save} className="flex flex-col gap-3">
      <Field
        label={fill(doctors.numberFor, { name })}
        type="tel"
        value={typedPhone}
        maxLength={60}
        autoFocus
        required
        onChange={(event) => setTypedPhone(event.target.value)}
      />
      {problem && (
        <p role="alert" className="body">
          {doctors.problems[problem]}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={isSaving}>
          {doctors.saveNumber}
        </Button>
        <Button look="link" onClick={() => setIsEditing(false)}>
          {doctors.cancel}
        </Button>
      </div>
    </form>
  );
}
