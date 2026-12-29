import { MedicineRow } from "@/components/medicines/medicine-row";
import { MedicineList } from "@/components/medicines/medicine-list";
import { getPhrases } from "@/server/language/get-phrases";
import { describeMedicine, getCaution } from "@/server/medicines/describe-medicine";
import { groupByTime } from "@/server/medicines/group-by-time";
import { describeTimes } from "@/shared/describe-times";
import type { PersonMedicine } from "@/server/medicines/get-medicines";

type MedicinesByTimeProps = { medicines: PersonMedicine[]; today: string };

/**
 * What one person takes, from morning to night. Several doctors can share a group, so each medicine
 * names its own. Those to ask a doctor about stay apart, so they never look like today's medicines.
 */
export async function MedicinesByTime({ medicines, today }: MedicinesByTimeProps) {
  const phrases = await getPhrases();
  const toAsk = medicines.filter((medicine) => getCaution(medicine, today, phrases));
  const current = medicines.filter((medicine) => !toAsk.includes(medicine));

  return (
    <div className="flex max-w-read-width flex-col gap-6">
      {groupByTime(current).map(({ time, medicines: group }) => (
        <section key={time ?? "unknown"}>
          <h2 className="body-strong yn-muted first-letter:uppercase">
            {time ? phrases.answers.times[time] : phrases.medicines.otherTimes}
          </h2>
          <ul>
            {group.map((medicine) => {
              const { id, ...row } = describeMedicine(medicine, medicines, today, phrases);

              return <MedicineRow key={id} {...row} when={describeWhen(medicine, time)} />;
            })}
          </ul>
        </section>
      ))}
      {toAsk.length > 0 && (
        <MedicineList
          medicines={toAsk.map((medicine) => describeMedicine(medicine, medicines, today, phrases))}
        />
      )}
    </div>
  );

  /** The heading already gives a known time, so only the food is left to say. */
  function describeWhen({ food, times_written }: PersonMedicine, time: string | null) {
    if (!time) {
      return describeTimes(
        { times: [], timesWritten: times_written ?? "", food: food ?? "" },
        phrases,
      );
    }

    const foodWords = phrases.medicines.food[food as keyof typeof phrases.medicines.food] ?? "";
    return foodWords.charAt(0).toUpperCase() + foodWords.slice(1);
  }
}
