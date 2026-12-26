"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES, TIP_ON_LEFT } from "@/components/ui/round-button";
import { usePhrases } from "@/hooks/use-phrases";
import { fill } from "@/shared/phrases/fill";
import type { ReactNode } from "react";

type EditableRowProps = {
  title: string;
  detail: string;
  /** For a test result, where the value matters more than the name. */
  isDetailMain?: boolean;
  isOpen: boolean;
  onOpen: () => void;
  onDone: () => void;
  /** Missing when it can't be removed. */
  onRemove?: () => void;
  /** Shown while a person still has to compare this with the paper. */
  warning: string | null;
  /** Missing when something must be filled in first. */
  onConfirm?: () => void;
  /** The boxes to edit. */
  children: ReactNode;
};

/** One thing read from a paper: shown as a line, and as boxes once someone taps the pencil. */
export function EditableRow(props: EditableRowProps) {
  const { check } = usePhrases();
  const { title, detail, isDetailMain, isOpen, onOpen, onDone } = props;
  const { onRemove, warning, onConfirm, children } = props;

  return (
    <div className="yn-check" role="group" aria-label={title}>
      <div className="yn-split">
        <div className="min-w-0 wrap-anywhere">
          <p className={isDetailMain ? "body" : "fact"}>{title}</p>
          {!isOpen && detail && <p className={isDetailMain ? "fact" : "body yn-muted"}>{detail}</p>}
        </div>
        {!isOpen && (
          <button
            type="button"
            aria-label={fill(check.editItem, { name: title })}
            onClick={onOpen}
            className={`${ROUND_BUTTON_CLASSES.plain} ${TIP_ON_LEFT}`}
          >
            <Icon name="change" />
          </button>
        )}
      </div>
      {isOpen && (
        <div className="flex flex-col gap-3 pt-3">
          {children}
          <div className="yn-split">
            <Button look="second" onClick={onDone}>
              {check.done}
            </Button>
            {onRemove && (
              <Button
                look="link"
                aria-label={fill(check.removeItem, { name: title })}
                onClick={onRemove}
              >
                {check.remove}
              </Button>
            )}
          </div>
        </div>
      )}
      {!isOpen && warning && (
        <div className="yn-caution body-strong">
          <span>{warning}</span>
          {onConfirm && (
            <button
              type="button"
              className="yn-btn yn-btn--compact body-strong"
              onClick={onConfirm}
            >
              {check.itsRight}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
