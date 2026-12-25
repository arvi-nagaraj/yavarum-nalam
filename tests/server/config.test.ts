import { afterEach, expect, test, vi } from "vitest";
import { getSarvamConnection } from "@/server/config";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("the live app names a missing Sarvam mode, and never uses the stand-in", () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("SARVAM_MODE", "");

  expect(() => getSarvamConnection()).toThrow("Missing setting: SARVAM_MODE");
});
