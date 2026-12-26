import { BackLink } from "@/components/ui/back-link";
import { EmergencyNumbers } from "@/components/ui/emergency-numbers";
import { phrases } from "@/shared/phrases/en";

const { emergency, menu, titles } = phrases;

export const metadata = { title: titles.emergency };

// Open to everyone, and needs no server, so it still works when sign-in or the database is down.
export default function EmergencyPage() {
  return (
    <div className="mx-auto flex w-full max-w-phone-width flex-1 flex-col gap-4 px-5 pt-7 pb-5">
      <BackLink href="/family">{menu.family}</BackLink>
      <h1 className="title">{titles.emergency}</h1>
      <EmergencyNumbers />
      <p className="small yn-muted">{emergency.checkedOn}</p>
    </div>
  );
}
