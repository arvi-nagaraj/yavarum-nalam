import { KolamMark } from "@/components/ui/kolam-mark";

/** The envelope the letter comes out of. It is only a picture, and is gone once the letter is open. */
export function Envelope() {
  return (
    <div aria-hidden="true" className="contents">
      <div className="envelope envelope-back" />
      <div className="envelope envelope-pocket">
        <EnvelopeShape line="M0 0L50 58L100 0V100H0Z" />
        <EnvelopeShape line="M0 100L42 49M100 100L58 49" />
      </div>
      <div className="envelope envelope-flap">
        <EnvelopeShape line="M0 0L50 100L100 0Z" />
        <span className="envelope-seal text-action">
          <KolamMark size={44} />
        </span>
      </div>
    </div>
  );
}

function EnvelopeShape({ line }: { line: string }) {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
      <path d={line} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
