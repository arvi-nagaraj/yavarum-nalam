import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.afterCall };

export default function AfterCallPage() {
  return <ComingSoon title={phrases.titles.afterCall} />;
}
