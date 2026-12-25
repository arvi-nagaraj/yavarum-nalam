import { ComingSoon } from "@/components/ui/coming-soon";
import { phrases } from "@/shared/phrases/en";

export const metadata = { title: phrases.titles.medicines };

export default function MedicinesPage() {
  return <ComingSoon title={phrases.titles.medicines} />;
}
