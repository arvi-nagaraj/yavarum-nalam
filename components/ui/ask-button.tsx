import { Icon } from "@/components/ui/icon";

/** The turmeric microphone. It is a picture for now; recording comes with the voice feature. */
export function AskButton({ isRaised = false }: { isRaised?: boolean }) {
  return (
    <span className={`yn-ask yn-ask--tab ${isRaised ? "" : "m-0! flex-none border-0!"}`}>
      <Icon name="ask" size={30} />
    </span>
  );
}
