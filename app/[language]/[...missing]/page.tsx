import { notFound } from "next/navigation";

// This page never has anything of its own to show, so Next.js can't check how fast it opens.
export const instant = false;

/** Any address we don't have, so the "not found" page is in the person's language too. */
export default function MissingPage() {
  notFound();
}
