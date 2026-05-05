"use client";

import { useEffect, useState } from "react";

export function ActiveUsersChip() {
  const [count, setCount] = useState<number>(1);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        const response = await fetch("/api/active-users", { cache: "no-store" });
        const data = (await response.json()) as { activeUsers?: number };

        if (isMounted && typeof data.activeUsers === "number") {
          setCount(Math.max(1, data.activeUsers));
        }
      } catch {
        if (isMounted) {
          setCount(1);
        }
      }
    }

    load();
    const interval = window.setInterval(load, 15000);

    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, []);

  return (
    <div className="stat-card">
      <span className="stat-label">Online now</span>
      <strong className="text-2xl">{count}</strong>
    </div>
  );
}
