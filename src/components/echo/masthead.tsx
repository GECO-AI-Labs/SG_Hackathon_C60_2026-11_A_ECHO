"use client";

import { ChartNoAxesColumn, Files, Inbox, ListChecks, PenLine } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { signOut } from "@/app/actions";

const NAV = [
  { href: "/", icon: Inbox, label: "Desk", hint: "Review queue, all four gates" },
  { href: "/write", icon: PenLine, label: "Write", hint: "Brief a new post" },
  { href: "/library", icon: Files, label: "Library", hint: "Search and add material" },
  { href: "/signals", icon: ChartNoAxesColumn, label: "Signals", hint: "Performance and insights" },
  { href: "/ledger", icon: ListChecks, label: "Ledger", hint: "Trust, rules and audit trail" },
];

export function Masthead({ name, pending, dateline }: { name: string; pending: number; dateline: string }) {
  const path = usePathname();
  return (
    <header className="border-b border-border bg-card print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 pt-4 text-[0.7rem] sm:px-6">
        <span className="kicker">{dateline}</span>
        <span className="kicker hidden sm:inline">Upskill Today · LinkedIn</span>
        <form action={signOut} className="flex items-center gap-3">
          <span className="kicker normal-case tracking-normal">{name}</span>
          <button className="kicker underline-offset-4 hover:text-foreground hover:underline">Sign out</button>
        </form>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-x-8 gap-y-3 px-4 pt-3 pb-0 sm:px-6">
        <Link href="/" className="group flex items-baseline gap-3 pb-3">
          <span className="font-serif text-4xl leading-none font-semibold tracking-tight">ECHO</span>
          <span className="hidden text-sm text-muted-foreground md:inline">LinkedIn content desk</span>
        </Link>
        <nav aria-label="Main navigation" className="flex w-full flex-wrap gap-1 pb-2 sm:w-auto">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                title={n.hint}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors focus-visible:outline-ring",
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <n.icon className="hidden size-4 sm:block" aria-hidden />
                {n.label}
                {n.href === "/" && pending > 0 && <span className="num text-xs">{pending}</span>}
              </Link>
            );
          })}
        </nav>

      </div>

    </header>
  );
}
