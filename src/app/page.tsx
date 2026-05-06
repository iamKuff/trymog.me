import Link from "next/link";
import { ActiveUsersChip } from "@/components/active-users-chip";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HOME_FEATURES } from "@/lib/constants";

export default function Home() {
  return (
    <div className="flex flex-col gap-8 pb-10">
      <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="hero-panel">
          <div className="inline-flex w-fit items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--panel)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-[var(--muted)] shadow-[0_20px_60px_rgba(19,18,15,0.08)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent)] shadow-[0_0_0_8px_rgba(201,107,44,0.14)]" />
            Live 1v1 Face Arena
          </div>
          <div className="space-y-5">
            <div className="space-y-4">
              <p className="eyebrow">Ommogle - Replica</p>
              <h1 className="max-w-4xl text-5xl font-black uppercase leading-[0.94] tracking-[-0.05em] text-[var(--ink)] sm:text-6xl lg:text-8xl">
                Original arena energy, cleaner product, sharper execution.
              </h1>
            </div>
            <p className="max-w-2xl text-lg leading-8 text-[var(--muted)] sm:text-xl">
              Spin up a solo geometry scan, jump into ranked battles, or host a
              private room for head-to-head duels. The experience is tuned for
              working flows only: age gate, guest access, real leaderboard data,
              scan reports, rooms, and browser video.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/lab" className={buttonVariants({ variant: "primary", size: "lg" })}>
              Start solo scan
            </Link>
            <Link
              href="/arena"
              className={buttonVariants({ variant: "secondary", size: "lg" })}
            >
              Enter the arena
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <ActiveUsersChip />
            <div className="stat-card">
              <span className="stat-label">Entry gate</span>
              <strong>18+ acknowledgement</strong>
            </div>
            <div className="stat-card">
              <span className="stat-label">Account style</span>
              <strong>Guest first, claim later</strong>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[2rem] border border-[var(--line-strong)] bg-[var(--ink)] p-6 text-[var(--paper)] shadow-[0_40px_100px_rgba(19,18,15,0.18)]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(44,163,154,0.32),transparent_48%),radial-gradient(circle_at_bottom_right,rgba(201,107,44,0.28),transparent_44%)]" />
          <div className="relative flex h-full flex-col gap-5">
            <div className="flex items-center justify-between">
              <span className="eyebrow text-[var(--paper-strong)]">Arena brief</span>
              <span className="rounded-full border border-white/15 px-3 py-1 text-[11px] uppercase tracking-[0.28em] text-white/70">
                Ranked + private
              </span>
            </div>
            <div className="rounded-[1.5rem] border border-white/10 bg-white/6 p-5 backdrop-blur">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/55">
                  Match flow
                </p>
                <ol className="space-y-3 text-sm text-white/80">
                  <li>
                    1. Complete the browser camera check and save a fresh solo
                    scan.
                  </li>
                  <li>
                    2. Join ranked matchmaking or spin up a private room code.
                  </li>
                  <li>
                    3. Compare geometry scores live, apply Elo, then climb the
                    board.
                  </li>
                </ol>
              </div>
            </div>
            <div className="grid gap-3">
              {HOME_FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-[1.3rem] border border-white/10 bg-white/6 p-4 backdrop-blur"
                >
                  <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--paper-strong)]">
                    {feature.title}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-white/72">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="soft-panel md:col-span-2">
          <p className="eyebrow">Product shape</p>
          <h2 className="section-title">
            Everything important sits in plain view.
          </h2>
          <p className="section-copy">
            Ommogle - Replica keeps the concept tight: face scan, ladder, live duel, and
            private rooms. It avoids decorative dead ends and keeps the core
            loop obvious on desktop and mobile.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link href="/leaderboard" className={cn("cta-card", "bg-[var(--paper)]")}>
              <span className="cta-card-title">Leaderboard</span>
              <span className="cta-card-copy">
                Real scoreboards backed by Supabase data.
              </span>
            </Link>
            <Link href="/claim" className={cn("cta-card", "bg-[var(--paper)]")}>
              <span className="cta-card-title">Claim your rank</span>
              <span className="cta-card-copy">
                Move guest progress into a permanent profile when auth is ready.
              </span>
            </Link>
          </div>
        </div>

        <div className="soft-panel border-[var(--teal-line)] bg-[linear-gradient(180deg,rgba(13,138,121,0.08),rgba(255,255,255,0.88))]">
          <p className="eyebrow">Legal baseline</p>
          <h2 className="section-title text-3xl">Adults only, clearly stated.</h2>
          <p className="section-copy">
            The site ships with privacy, terms, privacy choices, and takedown
            routes so the core experience is wrapped in real operational pages,
            not missing placeholders.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {[
              ["/tos", "Terms"],
              ["/privacy", "Privacy"],
              ["/privacy/choices", "Choices"],
              ["/takedown", "Takedown"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="rounded-full border border-[var(--line)] px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--muted)] transition hover:border-[var(--teal-line)] hover:text-[var(--ink)]"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
