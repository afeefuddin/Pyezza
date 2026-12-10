import { currentUser } from "@clerk/nextjs/server";
import { getHomeData } from "@/actions/dashboard";
import { HomeView } from "@/components/dashboard/home-view";

export default async function Dashboard() {
  const [data, user] = await Promise.all([
    getHomeData(),
    currentUser().catch(() => null),
  ]);
  return (
    <HomeView
      firstName={user?.firstName}
      data={
        data ?? {
          workspaces: [],
          channels: [],
          recent: [],
          activity: [],
          totalMessages: 0,
        }
      }
    />
  );
}
