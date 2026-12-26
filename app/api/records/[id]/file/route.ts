// Shows a paper's photo or PDF. The database decides who may see it, on every request.

import { getSignedInUser } from "@/server/access/get-signed-in-user";
import { findPaper } from "@/server/papers/get-papers";
import { readFile } from "@/server/papers/paper-files";

export async function GET(_request: Request, { params }: RouteContext<"/api/records/[id]/file">) {
  const { id } = await params;

  try {
    const paper = (await getSignedInUser()) ? await findPaper(id) : null;

    if (!paper) {
      return new Response(null, { status: 404 });
    }

    return new Response(await readFile(paper), {
      headers: {
        "Content-Type": paper.file_type,
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        // The browser must not treat an uploaded file as anything but this type.
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
