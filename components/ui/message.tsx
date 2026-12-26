import { KolamMark } from "@/components/ui/kolam-mark";
import type { ReactNode } from "react";

type MessageProps = {
  title: string;
  text?: string;
  isWaiting?: boolean;
  /** For a page with no header, so that it still has a main heading. */
  isPageTitle?: boolean;
  /** For a place where the words around it are centred too. A phone may still keep them left. */
  centered?: "always" | "onLaptop";
  children?: ReactNode;
};

const CENTERED_CLASSES = {
  always: "items-center! text-center",
  onLaptop: "laptop:items-center! laptop:text-center",
};

export function Message(props: MessageProps) {
  const { title, text, isWaiting, isPageTitle, centered, children } = props;
  const Heading = isPageTitle ? "h1" : "h2";

  return (
    <div
      className={`yn-message ${centered ? CENTERED_CLASSES[centered] : ""}`}
      role={isWaiting ? "status" : undefined}
    >
      {isWaiting && <KolamMark isDrawing size={56} />}
      <Heading className={isPageTitle ? "title" : "fact"}>{title}</Heading>
      {text && <p className="body yn-muted">{text}</p>}
      {children}
    </div>
  );
}
