import Link from "next/link";
import { Icon } from "@/components/ui/icon";

/** A whole row that opens a page. */
export function RowLink({ href, title, detail }: { href: string; title: string; detail?: string }) {
  return (
    <Link href={href} className="yn-row">
      <span>
        <span className="fact wrap-anywhere">{title}</span>
        {detail && <span className="body yn-muted">{detail}</span>}
      </span>
      <span className="flex-none text-action">
        <Icon name="open" />
      </span>
    </Link>
  );
}
