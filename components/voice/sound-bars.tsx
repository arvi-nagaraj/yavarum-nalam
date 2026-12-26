const TALLEST_PIXELS = 52;
const SHORTEST_PIXELS = 6;

/** Bars that follow the microphone. They are for the eye only: the words beside them say it too. */
export function SoundBars({ levels }: { levels: number[] }) {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-1 text-action"
      style={{ height: TALLEST_PIXELS }}
    >
      {levels.map((level, position) => (
        <span
          key={position}
          className="w-1 rounded-pill bg-current"
          style={{ height: Math.max(SHORTEST_PIXELS, Math.min(1, level * 2) * TALLEST_PIXELS) }}
        />
      ))}
    </div>
  );
}
