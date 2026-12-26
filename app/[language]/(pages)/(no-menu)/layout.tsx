import { AppLayout } from "@/components/ui/app-layout";

export default function NoMenuLayout({ children }: LayoutProps<"/[language]">) {
  return <AppLayout menu="none">{children}</AppLayout>;
}
