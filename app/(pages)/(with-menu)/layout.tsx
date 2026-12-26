import { AppLayout } from "@/components/ui/app-layout";

export default function WithMenuLayout({ children }: LayoutProps<"/">) {
  return <AppLayout menu="full">{children}</AppLayout>;
}
