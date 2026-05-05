"use client";

import { useEffect, useMemo, useState } from "react";
import { getGuestToken } from "@/lib/browser-session";
import { env } from "@/lib/env";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { buttonVariants } from "@/components/ui/button";

export function ClaimCard() {
  const googleReady = env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true";
  const guestToken = useMemo(() => getGuestToken(), []);
  const [status, setStatus] = useState("Waiting for sign-in.");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function detectAndClaim() {
      const supabase = getBrowserSupabase();
      if (!supabase || !guestToken) {
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active || !session) {
        return;
      }

      setBusy(true);
      setStatus("Claiming guest progress...");

      const response = await fetch("/api/profile/claim", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ guestToken }),
      });

      if (!active) {
        return;
      }

      const data = (await response.json()) as { error?: string };
      setStatus(data.error ?? "Guest run claimed into your permanent profile.");
      setBusy(false);
    }

    void detectAndClaim();
    return () => {
      active = false;
    };
  }, [guestToken]);

  async function signInWithGoogle() {
    const supabase = getBrowserSupabase();
    if (!supabase) {
      setStatus("Supabase public keys are missing.");
      return;
    }

    setBusy(true);
    setStatus("Redirecting to Google...");

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/claim`,
      },
    });

    if (error) {
      setStatus(error.message);
      setBusy(false);
    }
  }

  return (
    <section className="soft-panel">
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <p className="eyebrow">Account handoff</p>
          <h2 className="section-title text-4xl">Guest first, permanent later.</h2>
          <p className="section-copy">
            Your guest token is stored locally and can be merged into a profile
            later. The backend claim endpoint is included in this project so the
            merge flow is ready as soon as Google OAuth credentials are added in
            Supabase.
          </p>
        </div>
        <div className="rounded-[1.6rem] border border-[var(--line)] bg-[var(--paper)] p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">
            Current guest token
          </p>
          <p className="mt-3 break-all font-mono text-sm text-[var(--ink)]">
            {guestToken ?? "No guest session yet. Visit Lab or Arena first."}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              disabled={!googleReady || busy}
              onClick={googleReady ? () => void signInWithGoogle() : undefined}
              className={buttonVariants({
                variant: googleReady ? "primary" : "ghost",
                size: "md",
              })}
            >
              {googleReady ? "Claim with Google" : "Google auth not configured yet"}
            </button>
            <p className="text-sm leading-7 text-[var(--muted)]">
              Set <code>NEXT_PUBLIC_ENABLE_GOOGLE_AUTH=true</code> after you add
              a Google provider in Supabase to activate the claim flow.
            </p>
            <p className="text-sm leading-7 text-[var(--muted)]">{status}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
