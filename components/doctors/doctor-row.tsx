import { DoctorPhone } from "@/components/doctors/doctor-phone";
import { Icon } from "@/components/ui/icon";
import { findPhoneNumber } from "@/server/doctors/find-phone-number";
import { phrases } from "@/shared/phrases/en";
import type { Doctor } from "@/server/doctors/get-person-doctors";

type DoctorRowProps = { doctor: Doctor; isAdmin: boolean };

export function DoctorRow({ doctor, isAdmin }: DoctorRowProps) {
  const { id, name, specialty, hospital, address, phone } = doctor;
  const numberToCall = phone && findPhoneNumber(phone);
  const place = [hospital, address].filter(Boolean).join(", ");

  return (
    <li className="yn-doctor">
      <div className="yn-split">
        <div className="min-w-0">
          <h2 className="voice wrap-anywhere">{name}</h2>
          {specialty && <p className="body yn-muted">{specialty}</p>}
        </div>
        {numberToCall && (
          <a
            href={`tel:${numberToCall}`}
            className="yn-btn yn-btn--compact body-strong flex-none"
            aria-label={phrases.doctors.callDoctor(name)}
          >
            <Icon name="call" size={22} />
            {phrases.doctors.call}
          </a>
        )}
      </div>
      {place && <p className="body wrap-anywhere">{place}</p>}
      {phone && <p className="body">{phone}</p>}
      {(!phone || isAdmin) && <DoctorPhone doctorId={id} name={name} phone={phone} />}
    </li>
  );
}
