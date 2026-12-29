import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/icon";
import { KolamMark } from "@/components/ui/kolam-mark";
import type { ComponentProps } from "react";

const BUTTON_CLASSES = {
  main: "yn-btn body-strong",
  second: "yn-btn yn-btn--secondary body-strong",
  onHeader: "yn-btn yn-btn--on-header body-strong",
  link: "yn-link body-strong gap-2",
  /** An icon with its word beside it, for an action that needs no shape around it. */
  quiet:
    "body-strong inline-flex min-h-(--tap-main) cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-left text-action no-underline underline-offset-4 hover:underline",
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
      {isWaiting && <KolamMark isDrawing size={22} />}
      {icon && !isWaiting && <Icon name={icon} size={22} />}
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
