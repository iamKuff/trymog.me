"use client";

import { useEffect, useState } from "react";
import type { LeaderboardEntry } from "@/lib/types";

export function LeaderboardTable() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const response = await fetch("/api/leaderboard", { cache: "no-store" });
        const data = (await response.json()) as {
          entries?: LeaderboardEntry[];
        };

        if (isMounted) {
          setEntries(data.entries ?? []);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="soft-panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left">
          <thead>
            <tr className="border-b border-[var(--line)] text-xs uppercase tracking-[0.24em] text-[var(--muted)]">
              <th className="px-4 py-4">Rank</th>
              <th className="px-4 py-4">Handle</th>
              <th className="px-4 py-4">Rating</th>
              <th className="px-4 py-4">Record</th>
              <th className="px-4 py-4">Scan</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-[var(--muted)]">
                  Loading leaderboard...
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-[var(--muted)]">
                  No matches have landed yet. Run a scan, queue a duel, and make
                  the first entry.
                </td>
              </tr>
            ) : (
              entries.map((entry, index) => (
                <tr key={entry.id} className="border-b border-[var(--line)] last:border-b-0">
                  <td className="px-4 py-4 font-semibold">{index + 1}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col">
                      <strong className="text-sm uppercase tracking-[0.12em]">
                        {entry.displayName}
                      </strong>
                      <span className="text-sm text-[var(--muted)]">@{entry.handle}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4 font-semibold">{entry.rankPoints}</td>
                  <td className="px-4 py-4 text-sm text-[var(--muted)]">
                    {entry.wins}W / {entry.losses}L
                  </td>
                  <td className="px-4 py-4 text-sm text-[var(--muted)]">
                    {entry.scanScore ? entry.scanScore.toFixed(1) : "n/a"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
