// Reads papers as the signed-in person. The database hides other families and other people's drafts.

import { cache } from "react";
import { z } from "zod";
import { createServerSupabase } from "@/server/access/create-server-supabase";
import { ApiError } from "@/server/api-error";
import { paperDraftSchema, PAPER_TYPES } from "@/shared/schemas/paper";

const RECORD_FIELDS =
  "id,family_id,person_id,uploaded_by,file_type,status,job_id,type,doctor_id,lab_name,document_date,created_at";

const recordSchema = z.object({
  id: z.string(),
  family_id: z.string(),
  person_id: z.string(),
  uploaded_by: z.string(),
  file_type: z.enum(["image/jpeg", "application/pdf"]),
  status: z.enum(["uploaded", "reading", "ready", "confirmed", "failed"]),
  job_id: z.string().nullable(),
  type: z.enum(PAPER_TYPES).nullable(),
  doctor_id: z.string().nullable(),
  lab_name: z.string().nullable(),
  document_date: z.string().nullable(),
  created_at: z.string(),
});

export type PaperRecord = z.infer<typeof recordSchema>;

/** Null when it doesn't exist, was removed, or belongs to someone else. Nobody learns which. */
export async function findPaper(recordId: string) {
  if (!z.uuid().safeParse(recordId).success) {
    return null;
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("records").select(RECORD_FIELDS).eq("id", recordId);

  return z.array(recordSchema).parse(checkRead(data, error)).at(0) ?? null;
}

export async function getPaperDraft(recordId: string) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("records").select("draft").eq("id", recordId);
  const [row] = z
    .array(z.object({ draft: paperDraftSchema.nullable() }))
    .parse(checkRead(data, error));

  return row?.draft ?? null;
}

const draftNamesSchema = z.array(
  z.object({
    id: z.string(),
    // An odd draft must not stop Home from opening, so it only goes unnamed.
    draft: paperDraftSchema.pick({ type: true, doctor: true }).nullable().catch(null),
  }),
);

/** What was read as the type and the writer of each paper still to check. Nobody has confirmed it. */
export async function getDraftNames(recordIds: string[]) {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("records").select("id,draft").in("id", recordIds);
  const rows = draftNamesSchema.parse(checkRead(data, error));

  return new Map(rows.map(({ id, draft }) => [id, draft]));
}

/** Newest first: papers still to check, then saved ones by the date on them. */
export async function getPapers(personId?: string) {
  return readPapers(personId ?? null);
}

/** Read once for each page, however many parts of it need them. */
const readPapers = cache(async (personId: string | null) => {
  const supabase = await createServerSupabase();
  const query = supabase
    .from("records")
    .select(RECORD_FIELDS)
    .order("created_at", { ascending: false });
  const { data, error } = await (personId ? query.eq("person_id", personId) : query);
  const papers = z.array(recordSchema).parse(checkRead(data, error));
  const newestFirst = (key: "created_at" | "document_date") =>
    [...papers].sort((first, second) => (second[key] ?? "").localeCompare(first[key] ?? ""));

  return {
    toCheck: newestFirst("created_at").filter((paper) => paper.status !== "confirmed"),
    saved: newestFirst("document_date").filter((paper) => paper.status === "confirmed"),
  };
});

const doctorsSchema = z.array(
  z.object({ id: z.string(), name: z.string(), hospital: z.string().nullable() }),
);

export type SavedDoctor = z.infer<typeof doctorsSchema>[number];

export async function getDoctors() {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.from("doctors").select("id,name,hospital").order("name");

  return doctorsSchema.parse(checkRead(data, error));
}

/** Gives the rows, or stops the page. Its message could repeat health details, so it isn't logged. */
export function checkRead(data: unknown, error: { code: string } | null) {
  if (error) {
    console.warn(`database read failed: ${error.code}`);
    throw new ApiError("server_error");
  }

  return data;
}
