import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/lab", label: "Lab" },
  { href: "/arena", label: "Arena" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/claim", label: "Claim" },
];

export function SiteHeader() {
  return (
    <header className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between rounded-[1.6rem] border border-[var(--line)] bg-[rgba(255,250,242,0.7)] px-4 py-3 shadow-[0_20px_60px_rgba(19,18,15,0.06)] backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ink)] text-sm font-black uppercase tracking-[0.16em] text-[var(--paper)]">
            OR
          </span>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[var(--muted)]">
              Ommogle - Replica
            </p>
            <p className="text-sm text-[var(--ink)]">Replica arena, sharper execution.</p>
          </div>
        </Link>
        <nav className="hidden items-center gap-2 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-[var(--muted)] hover:bg-[var(--paper)] hover:text-[var(--ink)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/arena" className={cn(buttonVariants({ variant: "primary", size: "sm" }))}>
          Enter arena
        </Link>
      </div>
    </header>
  );
}
