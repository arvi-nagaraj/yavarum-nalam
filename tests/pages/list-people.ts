import type { Page } from "@playwright/test";

/** Everyone on Home. The first steps are a list there too, so list items alone aren't enough. */
export function listPeople(page: Page) {
  return page
    .getByRole("listitem")
    .filter({ has: page.locator('a[href^="/people/"][href$="/medicines"]') });
}
