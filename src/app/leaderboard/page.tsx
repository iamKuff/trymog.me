import { LeaderboardTable } from "@/components/leaderboard-table";

export default function LeaderboardPage() {
  return (
    <div className="grid gap-6">
      <section className="soft-panel">
        <p className="eyebrow">Leaderboard</p>
        <h1 className="section-title">The global ladder stays simple and legible.</h1>
        <p className="section-copy">
          Rankings are driven by Elo updates and your latest validated scan
          score. Guests can show up here too, then claim their run later.
        </p>
      </section>
      <LeaderboardTable />
    </div>
  );
}
