import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.doctors };

export default function DoctorsPage() {
  return <ComingSoon title={phrases.titles.doctors} />;
}
