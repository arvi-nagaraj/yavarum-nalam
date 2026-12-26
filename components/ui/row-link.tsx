import Link from "next/link";
import { Icon } from "@/components/ui/icon";

/** A whole row that opens a page. */
export function RowLink({ href, title, detail }: { href: string; title: string; detail?: string }) {
  return (
    <Link href={href} className="yn-row">
      <span>
        <span className="fact wrap-anywhere">{title}</span>
        {/* Any fainter would be too hard to read on a light page. */}
        {detail && <span className="small yn-muted opacity-90">{detail}</span>}
      </span>
      <span className="flex-none text-action">
        <Icon name="open" />
      </span>
    </Link>
  );
}
