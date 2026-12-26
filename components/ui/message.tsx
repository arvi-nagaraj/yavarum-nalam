import { KolamMark } from "@/components/ui/kolam-mark";
import type { ReactNode } from "react";

type MessageProps = {
  title: string;
  text?: string;
  isWaiting?: boolean;
  /** For a page with no header, so that it still has a main heading. */
  isPageTitle?: boolean;
  /** For a place where the words around it are centred too. */
  isCentered?: boolean;
  children?: ReactNode;
};

export function Message(props: MessageProps) {
  const { title, text, isWaiting, isPageTitle, isCentered, children } = props;
  const Heading = isPageTitle ? "h1" : "h2";

  return (
    <div
      className={`yn-message ${isCentered ? "items-center! text-center" : ""}`}
      role={isWaiting ? "status" : undefined}
    >
      {isWaiting && <KolamMark isDrawing size={56} />}
      <Heading className={isPageTitle ? "title" : "fact"}>{title}</Heading>
      {text && <p className="body yn-muted">{text}</p>}
      {children}
    </div>
  );
}
