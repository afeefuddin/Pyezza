import SidebarDemo from "@/components/sidebar";
import { getSidebarWorkspaces } from "@/actions/dashboard";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const workspaces = await getSidebarWorkspaces();
  return <SidebarDemo workspaces={workspaces}>{children}</SidebarDemo>;
}
