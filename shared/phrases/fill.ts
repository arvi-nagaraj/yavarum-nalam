/** Puts values into the blanks of a phrase: "Save for {name}" becomes "Save for Paati". */
export function fill(phrase: string, values: Record<string, string | number>) {
  return phrase.replace(/\{(\w+)\}/g, (blank, name: string) => String(values[name] ?? blank));
}
