"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import type { ComponentProps } from "react";

/** Sends its form, and can't be tapped twice while that is happening. */
export function SubmitButton(props: ComponentProps<typeof Button>) {
  const { pending: isSending } = useFormStatus();

  return <Button type="submit" disabled={isSending} {...props} />;
}
