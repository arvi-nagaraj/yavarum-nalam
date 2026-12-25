import { AppLayout } from "@/components/ui/app-layout";

export default function WithMenuLayout({ children }: LayoutProps<"/">) {
  return <AppLayout hasMenu>{children}</AppLayout>;
}
