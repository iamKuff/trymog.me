import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pb-8 pt-2 text-sm text-[var(--muted)] sm:px-6 lg:px-8">
      <div className="h-px w-full bg-[var(--line)]" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p>TryMogMe is an original arena build powered by Next.js and Supabase.</p>
        <div className="flex flex-wrap gap-4">
          <Link href="/tos">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/privacy/choices">Choices</Link>
          <Link href="/takedown">Takedown</Link>
        </div>
      </div>
    </footer>
  );
}
