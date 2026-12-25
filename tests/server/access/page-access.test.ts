import { expect, test } from "vitest";
import { findSafePath, needsLogin } from "@/server/access/page-access";

test.each(["/family", "/people/sample/visits", "/records/sample/check?from=home"])(
  "%s is a safe page to open next",
  (next) => expect(findSafePath(next)).toBe(next),
);

test.each([
  null,
  "",
  "https://example.com/home",
  "//example.com/home",
  "/\\example.com/home",
  "/\t/example.com/home",
  "/.//example.com/home",
  "javascript:alert(1)",
  "home",
  "/api/ask",
  "/auth/callback?code=other",
  "/home/../welcome",
])("%j goes to the first page instead", (next) => expect(findSafePath(next)).toBe("/setup"));

test("only whole page names need a login", () => {
  expect(needsLogin("/home")).toBe(true);
  expect(needsLogin("/people/sample/health")).toBe(true);
  expect(needsLogin("/homework")).toBe(false);
  expect(needsLogin("/emergency")).toBe(false);
});
