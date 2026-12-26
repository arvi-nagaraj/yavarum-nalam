// Reads what someone said after a call into a draft. Nothing here is saved.

import { ApiError } from "@/server/api-error";
import { buildRecapDraft } from "@/server/recaps/build-recap-draft";
import { fillForm } from "@/server/sarvam/fill-form";
import { parseRecap, requestRecap, type SpokenRecap } from "@/server/sarvam/request-recap";

export async function readRecap(recap: SpokenRecap) {
  try {
    const reply = await fillForm((problem) => requestRecap(recap, problem), parseRecap);

    return buildRecapDraft(recap.text, reply);
  } catch (error) {
    if (!(error instanceof ApiError)) {
      throw error;
    }

    // What the family told us must not be lost because Sarvam is down.
    return buildRecapDraft(recap.text, null);
  }
}
