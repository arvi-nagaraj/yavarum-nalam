import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import type { ComponentProps } from "react";

const BUTTON_CLASSES = {
  main: "yn-btn body-strong",
  second: "yn-btn yn-btn--secondary body-strong",
  onHeader: "yn-btn yn-btn--on-header body-strong",
  link: "yn-link body-strong gap-2",
};

type ButtonLook = { look?: keyof typeof BUTTON_CLASSES; isWide?: boolean; icon?: IconName };

export function Button({
  look = "main",
  isWide = false,
  icon,
  children,
  ...buttonProps
}: ComponentProps<"button"> & ButtonLook) {
  return (
    <button type="button" className={getClasses(look, isWide)} {...buttonProps}>
      {icon && <Icon name={icon} size={22} />}
      {children}
    </button>
  );
}

export function ButtonLink({
  look = "main",
  isWide = false,
  icon,
  children,
  ...linkProps
}: ComponentProps<typeof Link> & ButtonLook) {
  return (
    <Link className={getClasses(look, isWide)} {...linkProps}>
      {icon && <Icon name={icon} size={22} />}
      {children}
    </Link>
  );
}

function getClasses(look: keyof typeof BUTTON_CLASSES, isWide: boolean) {
  return isWide ? `${BUTTON_CLASSES[look]} yn-btn--wide` : BUTTON_CLASSES[look];
}
