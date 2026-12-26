import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { askLink } from "@/components/ui/menu-links";

/** The one yellow button on a laptop. On a phone, the raised microphone in the menu does this. */
export function AskLink() {
  return (
    <Link href={askLink.href} className="yn-btn body-strong border-ask! bg-ask! text-on-ask!">
      <Icon name={askLink.icon} />
      {askLink.label}
    </Link>
  );
}
