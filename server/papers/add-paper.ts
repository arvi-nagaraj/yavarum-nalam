// Takes a photo or PDF from the browser and stores it. Reading it is a separate step, so the
// photo is already safe if Sarvam is slow or down.

import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { ApiError } from "@/server/api-error";
import { isDemoSignIn } from "@/server/config";
import { callFunction } from "@/server/db/call-function";
import { findPaper } from "@/server/papers/get-papers";
import { saveFile } from "@/server/papers/paper-files";
import { requireFamily } from "@/server/family/get-family";

type NewPaper = { file: File; personId: string };

export async function addPaper({ file, personId }: NewPaper) {
  await requireFamily();

  const type = await readFileType(file);

  // Sarvam charges for each page. A photo is one page, but a stranger's PDF could have hundreds.
  if (type === "application/pdf" && isDemoSignIn()) {
    throw new ApiError("photo_needed");
  }

  const supabase = await createServerSupabase();
  const recordId = z
    .string()
    .parse(await callFunction(supabase, "add_paper", { person_id: personId, file_type: type }));
  const paper = await findPaper(recordId);

  if (!paper) {
    throw new ApiError("server_error");
  }

  try {
    await saveFile(paper, new File([file], "paper", { type }));
  } catch (error) {
    // Without its photo, the paper would only be an empty row in the list.
    await callFunction(supabase, "remove_paper", { record_id: recordId });
    throw error;
  }

  return { recordId };
}

/** Looks at the first bytes, because a browser only guesses the type from the file's name. */
async function readFileType(file: File) {
  const start = Buffer.from(await file.slice(0, 5).arrayBuffer());

  if (start.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
    return "image/jpeg";
  }

  if (start.toString("latin1") === "%PDF-") {
    return "application/pdf";
  }

  throw new ApiError("invalid_request");
}
