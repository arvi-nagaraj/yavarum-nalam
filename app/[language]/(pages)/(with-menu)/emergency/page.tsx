import { EmergencyNumbers } from "@/components/ui/emergency-numbers";
import { getPhrases } from "@/server/language/get-phrases";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const { search } = await getPhrases();

  return {
    title: search.emergencyTitle,
    description: search.emergencyDescription,
    alternates: { canonical: "/emergency" },
  };
}

// Open to everyone, and needs no server, so it still works when sign-in or the database is down.
export default async function EmergencyPage() {
  const { emergency, titles } = await getPhrases();
  return (
    <div className="flex w-full max-w-page flex-1 flex-col gap-5 px-5 pt-7 pb-5 laptop:px-7">
      <h1 className="title">{titles.emergency}</h1>
      <EmergencyNumbers />
      <p className="small yn-muted">{emergency.checkedOn}</p>
    </div>
  );
}
