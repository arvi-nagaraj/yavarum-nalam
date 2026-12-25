import { Message } from "@/components/ui/message";
import { phrases } from "@/shared/phrases/en";

export default function Loading() {
  return (
    <div className="p-5 laptop:p-7">
      <Message isWaiting title={phrases.states.loading} />
    </div>
  );
}
