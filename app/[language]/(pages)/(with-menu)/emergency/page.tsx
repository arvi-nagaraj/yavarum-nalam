import { EmergencyNumbers } from "@/components/ui/emergency-numbers";
import { createTitle } from "@/server/language/create-title";
import { getPhrases } from "@/server/language/get-phrases";

export const generateMetadata = createTitle("emergency");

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
