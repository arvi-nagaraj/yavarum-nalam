import { DoctorPhone } from "@/components/doctors/doctor-phone";
import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import { findPhoneNumber } from "@/server/doctors/find-phone-number";
import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";
import type { Doctor } from "@/server/doctors/get-person-doctors";

type DoctorRowProps = { doctor: Doctor; personId: string; isAdmin: boolean };

export async function DoctorRow({ doctor, personId, isAdmin }: DoctorRowProps) {
  const phrases = await getPhrases();
  const { id, name, specialty, hospital, address, phone } = doctor;
  const numberToCall = phone && findPhoneNumber(phone);
  const placeId = `place-${id}`;
  const nameId = `doctor-${id}`;
  const place = [hospital, address].filter(Boolean).join(", ");

  return (
    <li className="yn-doctor">
      <div className="yn-split">
        <div className="min-w-0">
          <h2 id={nameId} className="fact wrap-anywhere">
            {name}
          </h2>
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
      {place && (
        // The tap area is taller than one line, so without this a laptop shows uneven gaps.
        <div className="laptop:-my-2 flex items-center gap-2">
          <p id={placeId} className="body min-w-0 wrap-anywhere">
            {place}
          </p>
          <a
            href={getMapAddress(place)}
            target="_blank"
            rel="noreferrer"
            className={`${ROUND_BUTTON_CLASSES.plain} ${TIP_ON_LEFT}`}
            aria-label={phrases.doctors.openMap}
            aria-describedby={placeId}
          >
            <Icon name="place" />
          </a>
        </div>
      )}
      {phone && !isAdmin ? (
        <p className="body">{phone}</p>
      ) : (
        <DoctorPhone doctorId={id} name={name} phone={phone} />
      )}
      <div className="pt-2">
        <ButtonLink
          look="second"
          icon="details"
          href={`/people/${personId}/visit/${id}`}
          aria-describedby={nameId}
        >
          {phrases.doctors.openCard}
        </ButtonLink>
      </div>
    </li>
  );
}

/** A search, not a pin. Google gets the clinic only, never the doctor, the family or a medicine. */
function getMapAddress(place: string) {
  const query = new URLSearchParams({ api: "1", query: place });
  return `https://www.google.com/maps/search/?${query}`;
}
