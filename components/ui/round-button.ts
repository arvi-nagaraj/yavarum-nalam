// The look of a round button that shows only an icon. Give it an `aria-label`, which a
// laptop also shows as a tooltip. Add TIP_ON_LEFT near the right edge of a page.

/** Shows the button's `aria-label` on a laptop, on hover and for the keyboard. */
export const ICON_TIP = "yn-icon-tip";
export const TIP_ON_LEFT = "yn-icon-tip--left";

const ROUND =
  "yn-icon-tip flex size-(--tap-main) flex-none cursor-pointer items-center justify-center rounded-pill border";
const QUIET = "border-control-line bg-transparent text-action";

export const ROUND_BUTTON_CLASSES = {
  main: `${ROUND} border-action bg-action text-on-action`,
  second: `${ROUND} ${QUIET}`,
  /** Second on a phone, where calling comes first. A laptop can't call. */
  mainOnLaptop: `${ROUND} ${QUIET} laptop:border-action laptop:bg-action laptop:text-on-action`,
  onHeader:
    "yn-icon-tip flex size-(--tap-min) flex-none items-center justify-center rounded-pill text-on-header",
  /** Beside the one thing it changes, where a circle would be too much. */
  plain:
    "yn-icon-tip flex size-(--tap-min) flex-none cursor-pointer items-center justify-center rounded-pill border-0 bg-transparent p-0 text-action",
};
