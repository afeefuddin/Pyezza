"use server";
import { prisma } from "@repo/database";
import { getUser } from "./user";

export type RitualType =
  | "socialsips"
  | "wouldyourather"
  | "spotlight"
  | "celebration";

export type SidebarWorkspace = {
  publicId: string;
  name: string;
};

export type HomeChannel = {
  publicId: string;
  name: string | null;
  type: RitualType;
  workspaceId: string;
  workspaceName: string;
  sent: number;
  lastPostedAt: string | null;
  schedule: {
    daysOfWeek: number[]; // 0 = Monday … 6 = Sunday (matches the scheduler)
    timeOfDay: number; // seconds after midnight, in `timezone`
    timezone: string;
  } | null;
};

export type HomePost = {
  id: number;
  channelName: string | null;
  channelType: RitualType;
  workspaceName: string;
  content: string;
  status: "PENDING" | "CANCELLED" | "SENT";
  createdAt: string;
};

export type HomeData = {
  workspaces: (SidebarWorkspace & { onboardingCompleted: boolean })[];
  channels: HomeChannel[];
  recent: HomePost[];
  /** Messages per day for the last 14 days, oldest first. */
  activity: number[];
  totalMessages: number;
};

const ACTIVITY_DAYS = 14;

// Every query selects only fields that are safe to send to the browser
// (never the integration token).
export async function getSidebarWorkspaces(): Promise<SidebarWorkspace[]> {
  const user = await getUser();
  if (!user) return [];
  try {
    const rows = await prisma.integration.findMany({
      where: { userId: user.id },
      select: { publicId: true, teamName: true, teamId: true },
    });
    return rows.map((r) => ({ publicId: r.publicId, name: r.teamName || r.teamId }));
  } catch {
    return [];
  }
}

export async function getHomeData(): Promise<HomeData | null> {
  const user = await getUser();
  if (!user) return null;

  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (ACTIVITY_DAYS - 1));
  const mine = { channel: { integration: { userId: user.id } } };

  try {
    const [integrations, recent, lastTwoWeeks, totalMessages] =
      await prisma.$transaction([
        prisma.integration.findMany({
          where: { userId: user.id },
          select: {
            publicId: true,
            teamName: true,
            teamId: true,
            onboardingCompleted: true,
            channels: {
              where: { active: true },
              select: {
                publicId: true,
                channelName: true,
                type: true,
                setting: {
                  select: { daysOfWeek: true, timeOfday: true, timezone: true },
                },
                _count: { select: { Message: true } },
                Message: {
                  orderBy: { createdAt: "desc" },
                  take: 1,
                  select: { createdAt: true },
                },
              },
            },
          },
        }),
        prisma.message.findMany({
          where: mine,
          orderBy: { createdAt: "desc" },
          take: 8,
          select: {
            id: true,
            status: true,
            createdAt: true,
            template: { select: { content: true } },
            channel: {
              select: {
                channelName: true,
                type: true,
                integration: { select: { teamName: true, teamId: true } },
              },
            },
          },
        }),
        prisma.message.findMany({
          where: { ...mine, createdAt: { gte: since } },
          select: { createdAt: true },
        }),
        prisma.message.count({ where: mine }),
      ]);

    const activity = new Array<number>(ACTIVITY_DAYS).fill(0);
    for (const { createdAt } of lastTwoWeeks) {
      const day = new Date(createdAt);
      day.setHours(0, 0, 0, 0);
      const idx = Math.round((day.getTime() - since.getTime()) / 86_400_000);
      if (idx >= 0 && idx < ACTIVITY_DAYS) activity[idx]++;
    }

    return {
      workspaces: integrations.map((i) => ({
        publicId: i.publicId,
        name: i.teamName || i.teamId,
        onboardingCompleted: i.onboardingCompleted,
      })),
      channels: integrations.flatMap((i) =>
        i.channels.map((c) => ({
          publicId: c.publicId,
          name: c.channelName,
          type: c.type,
          workspaceId: i.publicId,
          workspaceName: i.teamName || i.teamId,
          sent: c._count.Message,
          lastPostedAt: c.Message[0]?.createdAt.toISOString() ?? null,
          schedule: c.setting
            ? {
                daysOfWeek: c.setting.daysOfWeek,
                timeOfDay: c.setting.timeOfday,
                timezone: c.setting.timezone,
              }
            : null,
        }))
      ),
      recent: recent.map((m) => ({
        id: m.id,
        channelName: m.channel.channelName,
        channelType: m.channel.type,
        workspaceName:
          m.channel.integration.teamName || m.channel.integration.teamId,
        content: m.template.content,
        status: m.status,
        createdAt: m.createdAt.toISOString(),
      })),
      activity,
      totalMessages,
    };
  } catch {
    return null;
  }
}
