import { KOLAM_MARK_LINE } from "@/shared/kolam-mark-line";

type KolamMarkProps = {
  size?: number;
  /** Draws its line again and again while someone waits. */
  isDrawing?: boolean;
  /** Draws its line one time and stays, when something is done. */
  isDrawnOnce?: boolean;
};

/** The small kolam beside the app's name, and the sign that something is loading. */
export function KolamMark({ size = 36, isDrawing = false, isDrawnOnce = false }: KolamMarkProps) {
  const drawnOnceClass = isDrawnOnce ? "yn-drawn-once flex-none" : undefined;

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="-65 -65 130 130"
      fill="none"
      stroke="currentColor"
      strokeWidth="5.5"
      strokeLinejoin="round"
      className={isDrawing ? "yn-drawing" : drawnOnceClass}
    >
      {/* A length of 100 lets the CSS draw it in per cent. */}
      <path d={KOLAM_MARK_LINE} pathLength={100} />
      {isDrawing && <path d={KOLAM_MARK_LINE} pathLength={100} />}
    </svg>
  );
}
