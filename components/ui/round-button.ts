// The look of a round button that shows only an icon. Give it an `aria-label`, and the same words
// as its `title`, which a laptop shows as a tooltip.

const ROUND =
  "flex size-(--tap-main) flex-none cursor-pointer items-center justify-center rounded-pill border";
const QUIET = "border-control-line bg-transparent text-action";

export const ROUND_BUTTON_CLASSES = {
  main: `${ROUND} border-action bg-action text-on-action`,
  second: `${ROUND} ${QUIET}`,
  /** Second on a phone, where calling comes first. A laptop can't call. */
  mainOnLaptop: `${ROUND} ${QUIET} laptop:border-action laptop:bg-action laptop:text-on-action`,
};
