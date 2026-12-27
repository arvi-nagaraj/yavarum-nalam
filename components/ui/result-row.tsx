import type { TestResult } from "@/shared/schemas/ask";

type ResultRowProps = Pick<TestResult, "name" | "value"> & {
  /** Left out where the page already says which report it is from. */
  source?: string;
  before?: string | null;
};

/** One saved test result, with the one before it. The value is what people look for. */
export function ResultRow({ name, value, source, before }: ResultRowProps) {
  return (
    <li className="yn-row block! min-h-0!">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="body min-w-0 wrap-anywhere">{name}</p>
        <p className="fact min-w-0 wrap-anywhere">{value}</p>
      </div>
      {source && <p className="body yn-muted">{source}</p>}
      {before && <p className="body yn-muted">{before}</p>}
    </li>
  );
}
