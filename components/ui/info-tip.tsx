"use client";

import { useId, useRef, type PointerEvent } from "react";
import { Icon } from "@/components/ui/icon";

type InfoTipProps = {
  /** What the note is about, for someone who can't see the icon. */
  label: string;
  text: string;
};

/** A short note behind an "i". It opens on a tap or a key as well, as a phone has no pointer. */
export function InfoTip({ label, text }: InfoTipProps) {
  const id = useId();
  const note = useRef<HTMLSpanElement>(null);

  function show() {
    if (!note.current?.matches(":popover-open")) {
      note.current?.showPopover();
    }
  }

  // A finger also "enters" the button, just before the tap that opens the note.
  function showForMouse(event: PointerEvent) {
    if (event.pointerType === "mouse") {
      show();
    }
  }

  function hideForMouse(event: PointerEvent) {
    if (event.pointerType === "mouse") {
      note.current?.hidePopover();
    }
  }

  return (
    <>
      <button
        type="button"
        className="yn-info"
        aria-label={label}
        aria-describedby={id}
        popoverTarget={id}
        popoverTargetAction="show"
        onPointerEnter={showForMouse}
        onPointerLeave={hideForMouse}
        onFocus={(event) => {
          // A click also gives focus, but only a key makes it visible.
          if (event.currentTarget.matches(":focus-visible")) {
            show();
          }
        }}
        onBlur={() => note.current?.hidePopover()}
      >
        <Icon name="info" size={20} />
      </button>
      <span ref={note} id={id} popover="auto" className="yn-tip small">
        {text}
      </span>
    </>
  );
}
