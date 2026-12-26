"use client";

import { DoctorPhone } from "@/components/doctors/doctor-phone";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { findPhoneNumber } from "@/server/doctors/find-phone-number";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import type { Doctor } from "@/server/doctors/get-person-doctors";

type DoctorRowProps = { doctor: Doctor; isAdmin: boolean };

export function DoctorRow({ doctor, isAdmin }: DoctorRowProps) {
  const phrases = usePhrases();
  const { id, name, specialty, hospital, address, phone } = doctor;
  const numberToCall = phone && findPhoneNumber(phone);
  const place = [hospital, address].filter(Boolean).join(", ");

  return (
    <li className="yn-doctor">
      <div className="yn-split">
        <div className="min-w-0">
          <h2 className="fact wrap-anywhere">{name}</h2>
          {specialty && <p className="body yn-muted">{specialty}</p>}
        </div>
        {numberToCall && (
          <a
            href={`tel:${numberToCall}`}
            className={`${ROUND_BUTTON_CLASSES.main} laptop:hidden!`}
            aria-label={fill(phrases.doctors.callDoctor, { name })}
          >
            <Icon name="call" />
          </a>
        )}
      </div>
      {place && <p className="body wrap-anywhere">{place}</p>}
      {phone && !isAdmin ? (
        <p className="body">{phone}</p>
      ) : (
        <DoctorPhone doctorId={id} name={name} phone={phone} />
      )}
    </li>
  );
}
