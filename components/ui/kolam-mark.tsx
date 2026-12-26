const MARK_LINE =
  "M13.4 -42.0C13.4 -32.3 6.9 -27.9 0.0 -21.0C-8.2 -12.8 -12.8 -8.2 -21.0 0.0C-27.9 6.9 -32.3 13.4 -42.0 13.4C-49.4 13.4 -55.4 7.4 -55.4 0.0C-55.4 -7.4 -49.4 -13.4 -42.0 -13.4C-32.3 -13.4 -27.9 -6.9 -21.0 0.0C-12.8 8.2 -8.2 12.8 0.0 21.0C6.9 27.9 13.4 32.3 13.4 42.0C13.4 49.4 7.4 55.4 0.0 55.4C-7.4 55.4 -13.4 49.4 -13.4 42.0C-13.4 32.3 -6.9 27.9 0.0 21.0C8.2 12.8 12.8 8.2 21.0 0.0C27.9 -6.9 32.3 -13.4 42.0 -13.4C49.4 -13.4 55.4 -7.4 55.4 0.0C55.4 7.4 49.4 13.4 42.0 13.4C32.3 13.4 27.9 6.9 21.0 0.0C12.8 -8.2 8.2 -12.8 0.0 -21.0C-6.9 -27.9 -13.4 -32.3 -13.4 -42.0C-13.4 -49.4 -7.4 -55.4 0.0 -55.4C7.4 -55.4 13.4 -49.4 13.4 -42.0Z";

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
      <path d={MARK_LINE} />
      {/* A length of 100 lets the CSS draw it in per cent. */}
      {isDrawing && <path d={MARK_LINE} pathLength={100} />}
    </svg>
  );
}
