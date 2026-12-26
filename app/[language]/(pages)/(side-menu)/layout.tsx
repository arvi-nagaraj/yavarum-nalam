import { AppLayout } from "@/components/ui/app-layout";

/** Pages opened from another page. A phone shows a way back, and a laptop keeps its side menu. */
export default function SideMenuLayout({ children }: LayoutProps<"/[language]">) {
  return <AppLayout menu="side">{children}</AppLayout>;
}
