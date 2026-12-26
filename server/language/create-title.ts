import { getPhrases } from "@/server/language/get-phrases";
import type { Phrases } from "@/shared/phrases/phrases";
import type { Metadata } from "next";

/** For a page's generateMetadata, so the browser tab is in the chosen language too. */
export function createTitle(page: keyof Phrases["titles"], more: Metadata = {}) {
  return async function generateMetadata(): Promise<Metadata> {
    return { title: (await getPhrases()).titles[page], ...more };
  };
}
