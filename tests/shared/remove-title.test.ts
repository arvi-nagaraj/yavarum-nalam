import { expect, it } from "vitest";
import { removeTitle } from "@/shared/remove-title";

it("removes a title, and not the start of a name", () => {
  expect(removeTitle("Mrs. Akhila R")).toBe("Akhila R");
  expect(removeTitle("Srinivasan")).toBe("Srinivasan");
  expect(removeTitle("Drisya")).toBe("Drisya");
});
