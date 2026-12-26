import type { TestResult } from "@/shared/schemas/ask";

/** One saved test result, with the one before it. */
export function ResultRow({ result, source, before }: Omit<TestResult, "id">) {
  return (
    <li className="yn-row block! min-h-0!">
      <p className="fact wrap-anywhere">{result}</p>
      <p className="body yn-muted">{source}</p>
      {before && <p className="body yn-muted">{before}</p>}
    </li>
  );
}
