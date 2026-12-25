import { afterEach, expect, test, vi } from "vitest";
import {
  getCurrentMedicines,
  getCurrentPerson,
  getFamilyPeople,
} from "@/server/sample-family/sample-records";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("the live app never gets made-up records", async () => {
  const [person] = await getFamilyPeople();
  vi.stubEnv("NODE_ENV", "production");

  await expect(getFamilyPeople()).rejects.toThrow("not_available");
  await expect(getCurrentPerson()).rejects.toThrow("not_available");
  await expect(getCurrentMedicines(person)).rejects.toThrow("not_available");
});
