import Link from "next/link";
import type { ComponentProps } from "react";

const BUTTON_CLASSES = {
  main: "yn-btn body-strong",
  second: "yn-btn yn-btn--secondary body-strong",
  onHeader: "yn-btn yn-btn--on-header body-strong",
  link: "yn-link body-strong",
};

type ButtonLook = { look?: keyof typeof BUTTON_CLASSES; isWide?: boolean };

export function Button({
  look = "main",
  isWide = false,
  ...buttonProps
}: ComponentProps<"button"> & ButtonLook) {
  return <button type="button" className={getClasses(look, isWide)} {...buttonProps} />;
}

export function ButtonLink({
  look = "main",
  isWide = false,
  ...linkProps
}: ComponentProps<typeof Link> & ButtonLook) {
  return <Link className={getClasses(look, isWide)} {...linkProps} />;
}

function getClasses(look: keyof typeof BUTTON_CLASSES, isWide: boolean) {
  return isWide ? `${BUTTON_CLASSES[look]} yn-btn--wide` : BUTTON_CLASSES[look];
}
