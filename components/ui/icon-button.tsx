import { Icon, type IconName } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import type { ComponentProps } from "react";

type IconButtonProps = Omit<ComponentProps<"button">, "children" | "className"> & {
  icon: IconName;
  /** Read out to blind people, and shown on a laptop as a tooltip. */
  label: string;
  look?: keyof typeof ROUND_BUTTON_CLASSES;
  /** For a button near the right edge of a page. */
  isTipOnLeft?: boolean;
};

export function IconButton(props: IconButtonProps) {
  const { icon, label, look = "second", isTipOnLeft = false, ...buttonProps } = props;

  return (
    <button
      type="button"
      aria-label={label}
      className={`${ROUND_BUTTON_CLASSES[look]} ${isTipOnLeft ? TIP_ON_LEFT : ""}`}
      {...buttonProps}
    >
      <Icon name={icon} />
    </button>
  );
}
