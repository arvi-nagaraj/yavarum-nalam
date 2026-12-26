import { KolamMark } from "@/components/ui/kolam-mark";
import { phrases } from "@/shared/phrases/en";

/** Fills the place of a page, or part of one, until it is ready. */
export function Loading() {
  return (
    <div role="status" className="yn-loading">
      <KolamMark isDrawing size={72} />
      <p className="body yn-muted">{phrases.states.loading}</p>
    </div>
  );
}
