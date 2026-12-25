import { Header } from "@/components/ui/header";
import { Message } from "@/components/ui/message";
import { phrases } from "@/shared/phrases/en";

export function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <Header title={title} />
      <div className="p-5 laptop:px-7">
        <Message title={phrases.states.comingSoonTitle} text={phrases.states.comingSoonText} />
      </div>
    </>
  );
}
