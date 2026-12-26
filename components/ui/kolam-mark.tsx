import { KOLAM_MARK_LINE } from "@/shared/kolam-mark-line";

type KolamMarkProps = {
  size?: number;
  /** Draws its line again and again while someone waits. */
  isDrawing?: boolean;
};

/** The small kolam beside the app's name, and the sign that something is loading. */
export function KolamMark({ size = 36, isDrawing = false }: KolamMarkProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="-65 -65 130 130"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinejoin="round"
      className={isDrawing ? "yn-drawing" : undefined}
    >
      <path d={KOLAM_MARK_LINE} />
      {/* A length of 100 lets the CSS draw it in per cent. */}
      {isDrawing && <path d={KOLAM_MARK_LINE} pathLength={100} />}
    </svg>
  );
}
