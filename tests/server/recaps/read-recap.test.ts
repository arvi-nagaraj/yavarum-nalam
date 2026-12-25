import { expect, it, vi } from "vitest";
import { ApiError } from "@/server/api-error";
import { readRecap } from "@/server/recaps/read-recap";
import { requestRecap } from "@/server/sarvam/request-recap";
import family from "@/tests/data/family.json";

vi.mock("@/server/sarvam/request-recap", { spy: true });

const [priya, , , paati] = family.people;

it("keeps the words and the clear readings when Sarvam is down", async () => {
  vi.mocked(requestRecap).mockRejectedValue(new ApiError("ai_unavailable"));
  const draft = await readRecap({
    text: "BP 124/78 இருந்துச்சு",
    about: paati,
    speaker: priya,
    people: family.people,
    today: family.today,
  });

  expect(draft).toMatchObject({ heardText: "BP 124/78 இருந்துச்சு", readings: [{ value: 124 }] });
});
