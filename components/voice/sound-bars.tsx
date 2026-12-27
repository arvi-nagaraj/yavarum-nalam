const TALLEST_PIXELS = 52;
const SHORTEST_SHARE = 0.12;

/** Bars that follow the microphone. They are for the eye only: the words beside them say it too. */
export function SoundBars({ levels }: { levels: number[] }) {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-1 text-action motion-reduce:invisible"
      style={{ height: TALLEST_PIXELS }}
    >
      {levels.map((level, position) => (
        <span
          key={position}
          className="h-full w-1 rounded-pill bg-current transition-transform duration-100 ease-linear"
          style={{ transform: `scaleY(${Math.max(SHORTEST_SHARE, Math.min(1, level * 2))})` }}
        />
      ))}
    </div>
  );
}
