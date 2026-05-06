"use client";

import { useState } from "react";
import { AGE_ACK_KEY } from "@/lib/browser-session";

export function AgeGate() {
  const [open, setOpen] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.localStorage.getItem(AGE_ACK_KEY) !== "true";
  });

  function accept() {
    window.localStorage.setItem(AGE_ACK_KEY, "true");
    setOpen(false);
  }

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <div className="absolute inset-0 bg-[rgba(20,18,15,0.72)] backdrop-blur-xl" />
      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/10 bg-[var(--ink)] p-6 text-[var(--paper)] shadow-[0_40px_120px_rgba(19,18,15,0.45)]">
        <p className="eyebrow text-white/65">Restricted 18+</p>
        <h2 className="mt-3 text-4xl font-black uppercase tracking-[-0.05em]">
          Adults only.
        </h2>
        <p className="mt-4 text-base leading-8 text-white/72">
          Ommogle - Replica includes live video rooms and adult-only competitive flows.
          By entering, you affirm that you are at least 18 years old.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={accept}
            className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--paper)] px-6 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--ink)]"
          >
            I am 18+
          </button>
          <a
            href="https://www.google.com"
            className="inline-flex h-12 items-center justify-center rounded-full border border-white/12 px-6 text-sm font-semibold uppercase tracking-[0.2em] text-white/74"
          >
            Exit
          </a>
        </div>
      </div>
    </div>
  );
}
