import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.checkPaper };

export default function CheckPaperPage() {
  return <ComingSoon title={phrases.titles.checkPaper} />;
}
