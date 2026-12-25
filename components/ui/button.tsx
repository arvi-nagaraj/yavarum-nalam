import Link from "next/link";
import type { ComponentProps } from "react";

const BUTTON_CLASSES = {
  main: "yn-btn body-strong",
  onHeader: "yn-btn yn-btn--on-header body-strong",
  link: "yn-link body-strong",
};

type ButtonLook = { look?: keyof typeof BUTTON_CLASSES };

export function Button({ look = "main", ...buttonProps }: ComponentProps<"button"> & ButtonLook) {
  return <button type="button" className={BUTTON_CLASSES[look]} {...buttonProps} />;
}

export function ButtonLink({
  look = "main",
  ...linkProps
}: ComponentProps<typeof Link> & ButtonLook) {
  return <Link className={BUTTON_CLASSES[look]} {...linkProps} />;
}
