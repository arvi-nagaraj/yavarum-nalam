// The look of a button that shows only an icon, for icons that most people know. Any other action
// has its word beside the icon: use Button with look="quiet". Give it an `aria-label`, which a laptop
// also shows as a tooltip.

/** Shows the button's `aria-label` on a laptop, on hover and for the keyboard. */
export const ICON_TIP = "yn-icon-tip";
export const TIP_ON_LEFT = "yn-icon-tip--left";

/** Ends a row. The margin puts the icon itself on the edge, not the empty space around it. */
export const ROW_END = `${TIP_ON_LEFT} -mr-3`;

const ICON_ONLY = `${ICON_TIP} flex size-(--tap-min) flex-none cursor-pointer items-center justify-center rounded-pill border-0 p-0`;

export const ROUND_BUTTON_CLASSES = {
  plain: `${ICON_ONLY} bg-transparent text-action hover:bg-surface-tint`,
  /** For the corner of a page, where the words matter more. */
  muted: `${ICON_ONLY} bg-transparent text-ink-muted hover:bg-surface-tint`,
  /** The only circle that always shows, for talking. */
  voice: `${ICON_ONLY} bg-surface-tint text-action`,
};
