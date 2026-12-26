"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { saveDoctorPhone, type DoctorPhoneProblem } from "@/server/doctors/doctor-actions";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";

type DoctorPhoneProps = { doctorId: string; name: string; phone: string | null };

/** The number, and a way to add a missing one or change one that is wrong. */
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

  if (!isEditing && phone) {
    return (
      <div className="flex items-center gap-1">
        <p className="body">{phone}</p>
        <button
          type="button"
          aria-label={fill(doctors.changeNumberFor, { name })}
          onClick={() => setIsEditing(true)}
          className={ROUND_BUTTON_CLASSES.plain}
        >
          <Icon name="change" />
        </button>
      </div>
    );
  }

  if (!isEditing) {
    return (
      <div>
        <Button
          look="link"
          aria-label={fill(doctors.addNumberFor, { name })}
          onClick={() => setIsEditing(true)}
        >
          {doctors.addNumber}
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
