import { MedicineRow } from "@/components/medicines/medicine-row";
import { ResultRow } from "@/components/ui/result-row";
import { getPhrases } from "@/server/language/get-phrases";
import { getTestName, formatValue } from "@/server/health/describe-reading";
import { describePrescribed } from "@/server/medicines/describe-medicine";
import { getPaperFacts } from "@/server/papers/get-paper-facts";

/** What a person confirmed from one document. The document's date and writer are shown above it. */
export async function PaperFacts({ recordId }: { recordId: string }) {
  const phrases = await getPhrases();
  const { medicines, readings } = await getPaperFacts(recordId);

  if (medicines.length === 0 && readings.length === 0) {
    return null;
  }

  return (
    <ul>
      {medicines.map((medicine) => (
        <MedicineRow key={medicine.id} {...describePrescribed(medicine, phrases)} />
      ))}
      {readings.map((reading) => (
        <ResultRow
          key={reading.id}
          name={getTestName(reading, phrases)}
          value={formatValue(reading)}
        />
      ))}
    </ul>
  );
}
