import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import type { ComponentProps } from "react";

const BUTTON_CLASSES = {
  main: "yn-btn body-strong",
  second: "yn-btn yn-btn--secondary body-strong",
  /** Talking, and nothing else. */
  talk: "yn-btn yn-btn--talk body-strong",
  link: "yn-link body-strong gap-2",
  /** A coloured word, with or without an icon, for an action that needs no shape around it. */
  quiet:
    "body inline-flex min-h-(--tap-main) cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-left text-action no-underline underline-offset-4 hover:underline",
};

type ButtonLook = { look?: keyof typeof BUTTON_CLASSES; isWide?: boolean; icon?: IconName };

export function Button({
  look = "main",
  isWide = false,
  icon,
  isWaiting = false,
  children,
  ...buttonProps
}: ComponentProps<"button"> & ButtonLook & { isWaiting?: boolean }) {
  return (
    <button type="button" className={getClasses(look, isWide)} {...buttonProps}>
      {/* In the icon's place, so nothing moves. */}
      {isWaiting && <KolamMark isDrawing size={20} />}
      {icon && !isWaiting && <Icon name={icon} size={20} />}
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
      {icon && <Icon name={icon} size={20} />}
      {children}
    </Link>
  );
}

function getClasses(look: keyof typeof BUTTON_CLASSES, isWide: boolean) {
  return isWide ? `${BUTTON_CLASSES[look]} yn-btn--wide` : BUTTON_CLASSES[look];
}
