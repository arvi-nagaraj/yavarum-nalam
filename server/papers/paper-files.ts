// Keeps the photo or PDF of each paper in private storage. Its rules follow the record's rules.

import { createServerSupabase } from "@/server/access/create-server-supabase";
import { ApiError } from "@/server/api-error";

const BUCKET = "papers";

type PaperPlace = { id: string; family_id: string };

export async function saveFile(paper: PaperPlace, file: File) {
  const supabase = await createServerSupabase();
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(getPath(paper), file, { contentType: file.type });

  if (error) {
    console.warn("paper could not be stored");
    throw new ApiError("server_error");
  }
}

export async function readFile(paper: PaperPlace) {
  const supabase = await createServerSupabase();
  const { data } = await supabase.storage.from(BUCKET).download(getPath(paper));

  if (!data) {
    throw new ApiError("paper_not_found");
  }

  return data;
}

export async function removeFile(paper: PaperPlace) {
  const supabase = await createServerSupabase();
  const { error } = await supabase.storage.from(BUCKET).remove([getPath(paper)]);

  if (error) {
    console.warn("paper file could not be removed");
    throw new ApiError("server_error");
  }
}

function getPath(paper: PaperPlace) {
  return `${paper.family_id}/${paper.id}`;
}
