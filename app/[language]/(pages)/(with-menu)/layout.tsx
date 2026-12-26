import { AppLayout } from "@/components/ui/app-layout";

export default function WithMenuLayout({ children }: LayoutProps<"/[language]">) {
  return <AppLayout menu="full">{children}</AppLayout>;
}
