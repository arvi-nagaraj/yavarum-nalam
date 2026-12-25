// Decides whether a value read from a paper is marked "Hard to read" for a person to check.

const CONFIDENCE_LINE = 0.85;

export function isHardToRead(confidence: number) {
  return confidence < CONFIDENCE_LINE;
}

export function needsCheck(value: string | null | undefined, confidence: number) {
  return isHardToRead(confidence) || !value?.trim();
}

/** Sarvam can be fully confident about an empty field, so an empty name or strength always counts. */
export function medicineNeedsCheck(
  medicine: { name?: string | null; strength?: string | null },
  confidence: { name: number; strength: number },
) {
  return (
    needsCheck(medicine.name, confidence.name) || needsCheck(medicine.strength, confidence.strength)
  );
}
