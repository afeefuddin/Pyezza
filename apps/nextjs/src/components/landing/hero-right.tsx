"use client";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Hash } from "lucide-react";

const ease = [0.22, 1, 0.36, 1] as const;

function Message({
  avatar,
  name,
  time,
  isApp,
  children,
}: {
  avatar: React.ReactNode;
  name: string;
  time: string;
  isApp?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-neutral-50">
      <div className="shrink-0">{avatar}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 leading-none">
          <span className="font-bold text-[15px] text-neutral-900">{name}</span>
          {isApp && (
            <span className="rounded-[3px] bg-neutral-200/80 px-1 py-px text-[10px] font-semibold uppercase tracking-wide text-neutral-600">
              App
            </span>
          )}
          <span className="text-xs text-neutral-500">{time}</span>
        </div>
        <div className="mt-1 text-[15px] leading-relaxed text-neutral-800">
          {children}
        </div>
      </div>
    </div>
  );
}

function Reaction({
  emoji,
  count,
  active,
}: {
  emoji: string;
  count: number;
  active?: boolean;
}) {
  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium " +
        (active
          ? "border-sky-300 bg-sky-50 text-sky-700"
          : "border-neutral-200 bg-neutral-50 text-neutral-600")
      }
    >
      <span className="text-sm leading-none">{emoji}</span>
      {count}
    </span>
  );
}

function Initial({
  letter,
  color,
  className = "",
}: {
  letter: string;
  color: string;
  className?: string;
}) {
  return (
    <span
      className={`flex items-center justify-center font-bold text-white ${color} ${className}`}
    >
      {letter}
    </span>
  );
}

export default function HeroRight() {
  const reduce = useReducedMotion();
  const enter = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 16 },
    animate: { opacity: 1, y: 0 },
    transition: reduce ? { duration: 0 } : { duration: 0.6, ease, delay },
  });

  return (
    <div className="relative mx-auto w-full max-w-[480px] lg:mr-0">
      <div className="pointer-events-none absolute -inset-6 rounded-[2rem] bg-primary/20 blur-3xl" />

      <motion.div
        {...enter(0.2)}
        className="relative overflow-hidden rounded-2xl bg-white text-left shadow-2xl shadow-black/40"
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
          <div className="flex items-center gap-1 font-bold text-neutral-900">
            <Hash className="h-4 w-4 text-neutral-500" strokeWidth={2.5} />
            water-cooler
          </div>
          <div className="flex items-center">
            <Initial letter="A" color="bg-sky-500" className="h-6 w-6 rounded-md border-2 border-white text-[10px]" />
            <Initial letter="M" color="bg-emerald-500" className="-ml-1.5 h-6 w-6 rounded-md border-2 border-white text-[10px]" />
            <Initial letter="R" color="bg-violet-500" className="-ml-1.5 h-6 w-6 rounded-md border-2 border-white text-[10px]" />
            <span className="ml-1.5 text-xs font-medium text-neutral-500">24</span>
          </div>
        </div>

        <div className="flex flex-col gap-1 p-3">
          <motion.div {...enter(0.5)}>
            <Message
              isApp
              name="Pyezza"
              time="10:30 AM"
              avatar={
                <Image
                  src="/pyezza-logo.png"
                  alt="Pyezza"
                  width={36}
                  height={36}
                  className="h-9 w-9 rounded-lg"
                />
              }
            >
              <div className="font-semibold">
                🌟 The Spotlight is on{" "}
                <span className="rounded bg-sky-100 px-0.5 font-medium text-sky-700">
                  @afeef
                </span>{" "}
                🌟
              </div>
              <div className="mt-1.5 border-l-4 border-neutral-300 pl-3 text-neutral-700">
                What&apos;s your favourite Slack app?
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Reaction emoji="🔥" count={6} active />
                <Reaction emoji="🥧" count={4} />
                <Reaction emoji="👀" count={2} />
              </div>
              <div className="mt-2 flex items-center gap-2 text-xs">
                <span className="flex">
                  <Initial letter="A" color="bg-sky-500" className="h-5 w-5 rounded text-[9px]" />
                  <Initial letter="M" color="bg-emerald-500" className="-ml-1 h-5 w-5 rounded border border-white text-[9px]" />
                </span>
                <span className="font-semibold text-sky-700">3 replies</span>
                <span className="text-neutral-500">Last reply just now</span>
              </div>
            </Message>
          </motion.div>

          <motion.div {...enter(0.9)}>
            <Message
              name="afeef"
              time="10:32 AM"
              avatar={
                <Initial letter="A" color="bg-sky-500" className="h-9 w-9 rounded-lg text-sm" />
              }
            >
              That&apos;s a no brainer! 🥧{" "}
              <Link
                href="/"
                className="text-sky-700 underline-offset-2 hover:underline"
              >
                pyezza.live
              </Link>
            </Message>
          </motion.div>
        </div>

        <div className="px-4 pb-4">
          <div className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-400">
            Message #water-cooler
          </div>
        </div>
      </motion.div>
    </div>
  );
}
