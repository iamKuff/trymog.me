"use client";

import { useCallback, useEffect, useState } from "react";
import { AGE_ACK_KEY, getGuestToken, setGuestToken } from "@/lib/browser-session";
import type { GuestSession } from "@/lib/types";

export function useGuestSession() {
  const [guest, setGuest] = useState<GuestSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const ensureGuest = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const sessionToken = getGuestToken();
      const ageAcknowledged =
        typeof window !== "undefined" &&
        window.localStorage.getItem(AGE_ACK_KEY) === "true";

      const response = await fetch("/api/auth/guest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          sessionToken,
          ageAcknowledged,
        }),
      });

      const data = (await response.json()) as { guest?: GuestSession; error?: string };

      if (!response.ok || !data.guest) {
        throw new Error(data.error ?? "Unable to initialize guest session.");
      }

      setGuest(data.guest);
      setGuestToken(data.guest.sessionToken);

      await fetch("/api/active-users/heartbeat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          guestToken: data.guest.sessionToken,
        }),
      }).catch(() => null);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to initialize guest session.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void ensureGuest();
    }, 0);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [ensureGuest]);

  return {
    guest,
    loading,
    error,
    ensureGuest,
  };
}
