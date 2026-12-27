import { describe, expect, it } from "vitest";
import { plainWordsSchema } from "@/server/sarvam/plain-words";

const isAccepted = (text: string) => plainWordsSchema(400).safeParse(text).success;

describe("a sentence made from the family's notes", () => {
  it.each([
    "It has been 12 days. Ask how her knee is now.",
    "Meena wrote on 3 May 2026 that her BP was 130/80.",
  ])("may hold ordinary numbers: %s", (text) => {
    expect(isAccepted(text)).toBe(true);
  });

  it.each([
    "Ring 90000 00000 for her.",
    "Ring +91-90000-00000 for her.",
    "எண் ௯௦௦௦௦௦௦௦௦௦",
    "See www.example.org for more.",
    "Open example.com/pay now.",
  ])("never holds a phone number or a link: %s", (text) => {
    expect(isAccepted(text)).toBe(false);
  });
});
