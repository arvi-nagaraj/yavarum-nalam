import { phrases } from "@/shared/phrases/en";
import type { ReactNode } from "react";

type MessageProps = {
  title: string;
  text?: string;
  isWaiting?: boolean;
  /** For a page with no header, so that it still has a main heading. */
  isPageTitle?: boolean;
  children?: ReactNode;
};

export function Message({ title, text, isWaiting, isPageTitle, children }: MessageProps) {
  const Heading = isPageTitle ? "h1" : "h2";

  return (
    <div className="yn-message">
      {isWaiting && (
        <span className="yn-dots" role="status" aria-label={phrases.states.loading}>
          <i />
          <i />
          <i />
        </span>
      )}
      <Heading className={isPageTitle ? "title" : "fact"}>{title}</Heading>
      {text && <p className="body yn-muted">{text}</p>}
      {children}
    </div>
  );
}
