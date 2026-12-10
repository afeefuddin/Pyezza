"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { SignOutButton, useUser } from "@clerk/nextjs";
import { Home, Layers, LogOut, Menu, Plus, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import useClientUser from "@/hooks/use-client-user";
import type { SidebarWorkspace } from "@/actions/dashboard";

export type ShellUser = {
  name?: string | null;
  email?: string | null;
  imageUrl?: string | null;
};

const WORKSPACE_TINTS = [
  "bg-orange-100 text-orange-700",
  "bg-amber-100 text-amber-800",
  "bg-rose-100 text-rose-700",
  "bg-teal-100 text-teal-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
];

export function workspaceTint(id: string) {
  const sum = id.split("").reduce((n, c) => n + c.charCodeAt(0), 0);
  return WORKSPACE_TINTS[sum % WORKSPACE_TINTS.length];
}

export default function SidebarDemo({
  children,
  workspaces,
}: {
  children: React.ReactNode;
  workspaces: SidebarWorkspace[];
}) {
  const { user } = useUser();
  const currentUser = useClientUser();
  return (
    <AppShell
      isAdmin={Boolean(currentUser?.isAdmin)}
      workspaces={workspaces}
      user={{
        name: user?.fullName,
        email: user?.primaryEmailAddress?.emailAddress,
        imageUrl: user?.imageUrl,
      }}
    >
      {children}
    </AppShell>
  );
}

export function AppShell({
  children,
  user,
  isAdmin,
  workspaces,
  disableSignOut = false,
}: {
  children: React.ReactNode;
  user: ShellUser;
  isAdmin: boolean;
  workspaces: SidebarWorkspace[];
  disableSignOut?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  const content = (
    <SidebarContent
      pathname={pathname}
      user={user}
      isAdmin={isAdmin}
      workspaces={workspaces}
      disableSignOut={disableSignOut}
    />
  );

  return (
    <div className="flex h-screen w-full flex-col bg-white md:flex-row">
      <aside className="hidden w-60 shrink-0 border-r border-neutral-200/80 bg-[#fafaf9] md:flex">
        {content}
      </aside>

      <div className="flex h-12 shrink-0 items-center justify-between border-b border-neutral-200/80 bg-[#fafaf9] px-3 md:hidden">
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
          className="rounded-md p-1.5 text-neutral-600 hover:bg-neutral-200/60"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Logo />
        <span className="w-8" />
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="backdrop"
              className="fixed inset-0 z-[90] bg-neutral-900/30 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              key="drawer"
              className="fixed inset-y-0 left-0 z-[100] flex w-72 border-r border-neutral-200 bg-[#fafaf9] shadow-xl md:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 40 }}
            >
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="absolute right-3 top-3.5 rounded-md p-1 text-neutral-500 hover:bg-neutral-200/60"
              >
                <X className="h-4 w-4" />
              </button>
              {content}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}

function NavLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch
      className={cn(
        "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13.5px] transition-colors",
        active
          ? "bg-neutral-200/70 font-medium text-neutral-900"
          : "text-neutral-600 hover:bg-neutral-200/40 hover:text-neutral-900"
      )}
    >
      {children}
    </Link>
  );
}

function SidebarContent({
  pathname,
  user,
  isAdmin,
  workspaces,
  disableSignOut,
}: {
  pathname: string;
  user: ShellUser;
  isAdmin: boolean;
  workspaces: SidebarWorkspace[];
  disableSignOut: boolean;
}) {
  const initials =
    user.name
      ?.split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "P";

  const nav = [
    { label: "Home", href: "/dashboard", icon: Home },
    { label: "Integrations", href: "/integrations", icon: Layers },
    ...(isAdmin ? [{ label: "Admin", href: "/admin", icon: ShieldCheck }] : []),
  ];

  const logoutButton = (
    <button
      type="button"
      aria-label="Log out"
      title="Log out"
      className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-neutral-200/60 hover:text-neutral-700"
    >
      <LogOut className="h-4 w-4" />
    </button>
  );

  return (
    <div className="flex w-full flex-col px-3 py-3">
      <div className="flex h-9 items-center px-2">
        <Logo />
      </div>

      <nav className="mt-4 flex flex-col gap-px">
        {nav.map(({ label, href, icon: Icon }) => {
          const active =
            href === "/integrations"
              ? pathname === href
              : pathname.startsWith(href);
          return (
            <NavLink key={href} href={href} active={active}>
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-primary" : "text-neutral-400"
                )}
              />
              {label}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-6 flex items-center justify-between px-2">
        <span className="text-xs font-medium text-neutral-500">Workspaces</span>
        <Link
          href="/api/auth/slack"
          prefetch={false}
          aria-label="Add a Slack workspace"
          title="Add a Slack workspace"
          className="rounded p-0.5 text-neutral-400 hover:bg-neutral-200/60 hover:text-neutral-700"
        >
          <Plus className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="mt-1 flex flex-col gap-px">
        {workspaces.length === 0 ? (
          <Link
            href="/api/auth/slack"
            prefetch={false}
            className="flex h-8 items-center gap-2.5 rounded-md px-2 text-[13.5px] text-neutral-500 hover:bg-neutral-200/40 hover:text-neutral-900"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded border border-dashed border-neutral-300">
              <Plus className="h-3 w-3" />
            </span>
            Add to Slack
          </Link>
        ) : (
          workspaces.map((w) => (
            <NavLink
              key={w.publicId}
              href={`/integrations/${w.publicId}`}
              active={pathname.startsWith(`/integrations/${w.publicId}`)}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-semibold",
                  workspaceTint(w.publicId)
                )}
              >
                {w.name.charAt(0).toUpperCase()}
              </span>
              <span className="truncate">{w.name}</span>
            </NavLink>
          ))
        )}
      </div>

      <div className="mt-auto flex items-center gap-2.5 rounded-lg px-2 py-2">
        <Avatar className="h-7 w-7">
          {user.imageUrl && <AvatarImage src={user.imageUrl} />}
          <AvatarFallback className="bg-orange-100 text-[11px] font-semibold text-orange-700">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[13px] font-medium text-neutral-900">
            {user.name || "Your account"}
          </p>
          {user.email && (
            <p className="truncate text-xs text-neutral-500">{user.email}</p>
          )}
        </div>
        {disableSignOut ? (
          logoutButton
        ) : (
          <SignOutButton redirectUrl="/">{logoutButton}</SignOutButton>
        )}
      </div>
    </div>
  );
}

export const Logo = () => {
  return (
    <Link
      href="#"
      className="font-normal flex space-x-2 items-center text-sm text-black py-1 relative z-20"
    >
      <div className="h-5 w-6 bg-primary rounded-br-lg rounded-tr-sm rounded-tl-lg rounded-bl-sm flex-shrink-0" />
      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="font-bold text-2xl text-black dark:text-white whitespace-pre"
      >
        Pyezza
      </motion.span>
    </Link>
  );
};
export const LogoIcon = () => {
  return (
    <Link
      href="#"
      className="font-normal flex space-x-2 items-center text-sm text-primary py-1 relative z-20"
    >
      <div className="h-5 w-6 bg-primary rounded-br-lg rounded-tr-sm rounded-tl-lg rounded-bl-sm flex-shrink-0" />
    </Link>
  );
};
