import { Icon, type IconName } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES, ROW_END } from "@/components/ui/round-button";
import type { ComponentProps } from "react";

type IconButtonProps = Omit<ComponentProps<"button">, "children" | "className"> & {
  icon: IconName;
  /** Read out to blind people, and shown on a laptop as a tooltip. */
  label: string;
  look?: keyof typeof ROUND_BUTTON_CLASSES;
  /** For a button at the right end of a row. */
  isRowEnd?: boolean;
};

export function IconButton(props: IconButtonProps) {
  const { icon, label, look = "plain", isRowEnd = false, ...buttonProps } = props;

  return (
    <button
      type="button"
      aria-label={label}
      className={`${ROUND_BUTTON_CLASSES[look]} ${isRowEnd ? ROW_END : ""}`}
      {...buttonProps}
    >
      <Icon name={icon} />
    </button>
  );
}
