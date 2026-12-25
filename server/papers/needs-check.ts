// Decides whether a value read from a paper is marked "Hard to read" for a person to check.

const CONFIDENCE_LINE = 0.85;

export function isHardToRead(confidence: number) {
  return confidence < CONFIDENCE_LINE;
}

/** Sarvam can be fully confident about an empty field, so an empty value always counts. */
export function needsCheck(value: string | null | undefined, confidence: number) {
  return isHardToRead(confidence) || !value?.trim();
}
