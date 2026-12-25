import { AppLayout } from "@/components/ui/app-layout";

export default function NoMenuLayout({ children }: LayoutProps<"/">) {
  return <AppLayout hasMenu={false}>{children}</AppLayout>;
}
