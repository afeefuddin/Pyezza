"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, ChevronRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HomeChannel, HomeData, RitualType } from "@/actions/dashboard";
import {
  formatDays,
  formatTimeOfDay,
  nextPostLabel,
  timezoneCity,
} from "@/lib/schedule";

const RITUALS: Record<
  RitualType,
  { name: string; emoji: string; tile: string; blurb: string }
> = {
  socialsips: {
    name: "Social Sips",
    emoji: "🥤",
    tile: "bg-[#fcf1e6]",
    blurb: "Light questions that get everyone chatting",
  },
  wouldyourather: {
    name: "Would You Rather",
    emoji: "🤔",
    tile: "bg-[#fff4e4]",
    blurb: "Two options, one pick, plenty of debate",
  },
  spotlight: {
    name: "Spotlight",
    emoji: "🌟",
    tile: "bg-[#f9efe5]",
    blurb: "One teammate in the spotlight, a few questions",
  },
  celebration: {
    name: "Celebrations",
    emoji: "🎉",
    tile: "bg-[#fcf1e6]",
    blurb: "Birthdays and milestones",
  },
};

const ease = [0.22, 1, 0.36, 1] as const;

/** Time-dependent text is rendered only after mount so it uses the viewer's clock. */
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  return now;
}

function useFadeIn() {
  const reduce = useReducedMotion();
  return (i: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 6 },
    animate: { opacity: 1, y: 0 },
    transition: reduce ? { duration: 0 } : { duration: 0.35, ease, delay: i * 0.04 },
  });
}

export function HomeView({
  data,
  firstName,
}: {
  data: HomeData;
  firstName?: string | null;
}) {
  const now = useNow();
  const fade = useFadeIn();
  const { workspaces, channels, recent, activity, totalMessages } = data;
  const lastWeek = activity.slice(-7).reduce((a, b) => a + b, 0);
  const lastTwoWeeks = activity.reduce((a, b) => a + b, 0);
  const setupDone =
    workspaces.length > 0 && channels.some((c) => c.schedule !== null);
  const newRitualHref =
    workspaces.length === 1
      ? `/integrations/${workspaces[0].publicId}/c/new`
      : "/integrations";

  const greeting = !now
    ? "Welcome back"
    : now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 18
        ? "Good afternoon"
        : "Good evening";

  return (
    <div className="min-h-full bg-white">
      <div className="sticky top-0 z-10 flex h-12 items-center justify-between border-b border-neutral-200/80 bg-white/90 px-4 backdrop-blur sm:px-6">
        <span className="text-[13.5px] font-medium text-neutral-900">Home</span>
        <Link
          href="/api/auth/slack"
          prefetch={false}
          className="inline-flex h-8 items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 text-[13px] font-medium text-neutral-700 shadow-sm transition-colors hover:bg-neutral-50 hover:text-neutral-900"
        >
          <Image src="/slack.svg" alt="" width={14} height={14} />
          Add to Slack
        </Link>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <motion.div {...fade(0)}>
          <h1 className="text-[22px] font-semibold tracking-tight text-neutral-900">
            {greeting}
            {firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {!setupDone
              ? "Let's get Pyezza posting in your Slack."
              : lastWeek > 0
                ? `Pyezza posted ${lastWeek} message${lastWeek === 1 ? "" : "s"} across your channels in the last 7 days.`
                : "It's been a quiet week. Your next rituals are lined up below."}
          </p>
        </motion.div>

        {!setupDone && (
          <motion.div {...fade(1)} className="mt-6">
            <SetupChecklist
              hasWorkspace={workspaces.length > 0}
              hasChannel={channels.length > 0}
              newRitualHref={newRitualHref}
            />
          </motion.div>
        )}

        {workspaces.length > 0 && (
          <motion.div
            {...fade(2)}
            className="mt-6 grid grid-cols-2 overflow-hidden rounded-xl border border-neutral-200/80 lg:grid-cols-4"
          >
            <Stat label="Workspaces" value={workspaces.length} />
            <Stat label="Active rituals" value={channels.length} className="border-l" />
            <Stat
              label="Messages sent"
              value={totalMessages}
              className="border-t lg:border-l lg:border-t-0"
            />
            <div className="border-l border-t border-neutral-200/80 px-4 py-3.5 lg:border-t-0">
              <p className="text-xs text-neutral-500">Last 14 days</p>
              <div className="mt-1 flex items-end justify-between gap-3">
                <span className="text-xl font-semibold tabular-nums text-neutral-900">
                  {lastTwoWeeks}
                </span>
                <Sparkline values={activity} />
              </div>
            </div>
          </motion.div>
        )}

        {channels.length > 0 && (
          <motion.section {...fade(3)} className="mt-10">
            <SectionHeader
              title="Rituals"
              count={channels.length}
              action={
                <Link
                  href={newRitualHref}
                  className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[13px] font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                >
                  <Plus className="h-3.5 w-3.5" /> New ritual
                </Link>
              }
            />
            <RitualTable channels={channels} now={now} />
          </motion.section>
        )}

        {workspaces.length > 0 && (
          <div className="mt-10 grid gap-10 lg:grid-cols-5">
            <motion.section {...fade(4)} className="min-w-0 lg:col-span-3">
              <SectionHeader title="Recently posted" />
              <RecentPosts
                posts={recent}
                now={now}
                nextUp={
                  now
                    ? channels
                        .map((c) => (c.schedule ? nextPostLabel(c.schedule, now) : null))
                        .find(Boolean) ?? null
                    : null
                }
              />
            </motion.section>
            <motion.section {...fade(5)} className="min-w-0 lg:col-span-2">
              <SectionHeader title="Start a ritual" />
              <div className="flex flex-col gap-1">
                {(["socialsips", "wouldyourather", "spotlight"] as const).map(
                  (key) => {
                    const r = RITUALS[key];
                    return (
                      <Link
                        key={key}
                        href={newRitualHref}
                        className="group flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-neutral-50"
                      >
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg",
                            r.tile
                          )}
                        >
                          {r.emoji}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-medium text-neutral-900">
                            {r.name}
                          </span>
                          <span className="block truncate text-[13px] text-neutral-500">
                            {r.blurb}
                          </span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-neutral-300 transition-transform group-hover:translate-x-0.5 group-hover:text-neutral-500" />
                      </Link>
                    );
                  }
                )}
              </div>
            </motion.section>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className?: string;
}) {
  return (
    <div className={cn("border-neutral-200/80 px-4 py-3.5", className)}>
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-neutral-900">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...values);
  return (
    <div className="flex h-7 items-end gap-[3px]" aria-hidden>
      {values.map((v, i) => (
        <motion.span
          key={i}
          className={cn(
            "w-[5px] rounded-sm",
            v > 0 ? "bg-primary/80" : "bg-neutral-200"
          )}
          initial={{ height: reduce ? `${Math.max(12, (v / max) * 100)}%` : 2 }}
          animate={{ height: `${Math.max(12, (v / max) * 100)}%` }}
          transition={reduce ? { duration: 0 } : { duration: 0.5, ease, delay: 0.2 + i * 0.02 }}
        />
      ))}
    </div>
  );
}

function SectionHeader({
  title,
  count,
  action,
}: {
  title: string;
  count?: number;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex h-7 items-center justify-between">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold text-neutral-900">
        {title}
        {count !== undefined && (
          <span className="rounded-md bg-neutral-100 px-1.5 text-xs font-medium tabular-nums text-neutral-500">
            {count}
          </span>
        )}
      </h2>
      {action}
    </div>
  );
}

function RitualTable({
  channels,
  now,
}: {
  channels: HomeChannel[];
  now: Date | null;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200/80">
      <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_minmax(0,1.2fr)_64px_84px] gap-4 border-b border-neutral-200/80 bg-neutral-50/70 px-4 py-2 text-xs font-medium text-neutral-500 md:grid">
        <span>Channel</span>
        <span>Schedule</span>
        <span>Next post</span>
        <span className="text-right">Sent</span>
        <span className="text-right">Status</span>
      </div>
      {channels.map((c) => {
        const r = RITUALS[c.type];
        const next = c.schedule && now ? nextPostLabel(c.schedule, now) : null;
        return (
          <Link
            key={c.publicId}
            href={`/integrations/${c.workspaceId}/c/${c.publicId}`}
            className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b border-neutral-100 px-4 py-3 text-[13.5px] transition-colors last:border-b-0 hover:bg-neutral-50 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_minmax(0,1.2fr)_64px_84px]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base",
                  r.tile
                )}
              >
                {r.emoji}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium text-neutral-900">
                  #{c.name ?? "unnamed"}
                </span>
                <span className="block truncate text-xs text-neutral-500">
                  {r.name} · {c.workspaceName}
                </span>
              </span>
            </span>

            <span className="order-last col-span-2 truncate pl-11 text-xs text-neutral-500 md:order-none md:col-span-1 md:pl-0 md:text-[13.5px] md:text-neutral-700">
              {c.schedule ? (
                <>
                  {formatDays(c.schedule.daysOfWeek)} ·{" "}
                  {formatTimeOfDay(c.schedule.timeOfDay)}
                  <span className="hidden text-neutral-400 lg:inline">
                    {" "}
                    ({timezoneCity(c.schedule.timezone)})
                  </span>
                </>
              ) : (
                "No schedule yet"
              )}
            </span>

            <span className="hidden truncate text-neutral-700 md:block">
              {next ?? <span className="text-neutral-400">—</span>}
            </span>

            <span className="hidden text-right tabular-nums text-neutral-700 md:block">
              {c.sent}
            </span>

            <span className="flex justify-end">
              {c.schedule ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Live
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                  Set up
                </span>
              )}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

function dayLabel(date: Date, now: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const t = new Date(now);
  t.setHours(0, 0, 0, 0);
  const diff = Math.round((t.getTime() - d.getTime()) / 86_400_000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function RecentPosts({
  posts,
  now,
  nextUp,
}: {
  posts: HomeData["recent"];
  now: Date | null;
  nextUp: string | null;
}) {
  const groups = useMemo(() => {
    if (!now) return [];
    const out: { label: string; items: typeof posts }[] = [];
    for (const p of posts) {
      const label = dayLabel(new Date(p.createdAt), now);
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(p);
      else out.push({ label, items: [p] });
    }
    return out;
  }, [posts, now]);

  if (posts.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-200 px-5 py-8 text-center">
        <p className="text-[13.5px] font-medium text-neutral-900">
          Nothing posted yet
        </p>
        <p className="mt-1 text-[13px] text-neutral-500">
          {nextUp
            ? `Pyezza's first message goes out ${nextUp.replace(/^(\w)/, (m) => m.toLowerCase())}.`
            : "Messages appear here once a ritual is scheduled."}
        </p>
      </div>
    );
  }

  if (!now) {
    return <div className="h-48 animate-pulse rounded-xl bg-neutral-50" />;
  }

  return (
    <div className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g.label}>
          <p className="mb-1.5 text-xs font-medium text-neutral-500">{g.label}</p>
          <div className="overflow-hidden rounded-xl border border-neutral-200/80">
            {g.items.map((p) => (
              <div
                key={p.id}
                className="flex gap-3 border-b border-neutral-100 px-4 py-3 last:border-b-0"
              >
                <Image
                  src="/pyezza-logo.png"
                  alt=""
                  width={28}
                  height={28}
                  className="mt-0.5 h-7 w-7 shrink-0 rounded-md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-[13.5px] font-medium text-neutral-900">
                      #{p.channelName ?? "unnamed"}{" "}
                      <span className="font-normal text-neutral-400">
                        · {RITUALS[p.channelType].name}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-neutral-400">
                      {new Date(p.createdAt).toLocaleTimeString(undefined, {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-neutral-600">
                    {p.content}
                  </p>
                  {p.status !== "SENT" && (
                    <span
                      className={cn(
                        "mt-1.5 inline-block rounded px-1.5 py-px text-[11px] font-medium",
                        p.status === "PENDING"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-neutral-100 text-neutral-500"
                      )}
                    >
                      {p.status === "PENDING" ? "Sending" : "Cancelled"}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function SetupChecklist({
  hasWorkspace,
  hasChannel,
  newRitualHref,
}: {
  hasWorkspace: boolean;
  hasChannel: boolean;
  newRitualHref: string;
}) {
  const steps = [
    {
      title: "Add Pyezza to Slack",
      body: "Connect a workspace. It takes a few clicks.",
      done: hasWorkspace,
      href: "/api/auth/slack",
      cta: "Add to Slack",
    },
    {
      title: "Pick a channel and a ritual",
      body: "Choose where Pyezza lives and what it runs there.",
      done: hasChannel,
      href: newRitualHref,
      cta: "Choose channel",
    },
    {
      title: "Set the schedule",
      body: "Pick the days, time and timezone for each ritual.",
      done: false,
      href: newRitualHref,
      cta: "Set schedule",
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const current = steps.findIndex((s) => !s.done);

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200/80">
      <div className="flex items-center justify-between gap-4 border-b border-neutral-200/80 bg-neutral-50/70 px-4 py-3">
        <p className="text-[13.5px] font-semibold text-neutral-900">
          Get Pyezza running
        </p>
        <div className="flex items-center gap-2.5">
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-neutral-200">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${(doneCount / steps.length) * 100}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-neutral-500">
            {doneCount} of {steps.length}
          </span>
        </div>
      </div>
      {steps.map((s, i) => (
        <div
          key={s.title}
          className={cn(
            "flex items-center gap-3 border-b border-neutral-100 px-4 py-3.5 last:border-b-0",
            i === current ? "bg-white" : "bg-white"
          )}
        >
          <span
            className={cn(
              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
              s.done
                ? "border-primary bg-primary text-white"
                : i === current
                  ? "border-primary text-primary"
                  : "border-neutral-300 text-neutral-400"
            )}
          >
            {s.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "text-[13.5px] font-medium",
                s.done ? "text-neutral-400 line-through" : "text-neutral-900"
              )}
            >
              {s.title}
            </p>
            {!s.done && <p className="text-[13px] text-neutral-500">{s.body}</p>}
          </div>
          {i === current && (
            <Link
              href={s.href}
              prefetch={false}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-neutral-900 px-3 text-[13px] font-medium text-white transition-colors hover:bg-neutral-800"
            >
              {i === 0 && <Image src="/slack.svg" alt="" width={14} height={14} />}
              {s.cta}
              {i !== 0 && <ArrowRight className="h-3.5 w-3.5" />}
            </Link>
          )}
        </div>
      ))}
    </div>
  );
}
