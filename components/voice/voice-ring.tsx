const LARGEST_GROWTH = 0.25;

/** Grows with the voice and is still in silence, so people see that they are heard. */
export function VoiceRing({ level }: { level: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 -z-1 rounded-pill bg-ask opacity-45 transition-transform duration-100 ease-linear motion-reduce:hidden"
      style={{ transform: `scale(${1 + Math.min(1, level * 2) * LARGEST_GROWTH})` }}
    />
  );
}
