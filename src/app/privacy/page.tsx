import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="grid gap-6">
      <section className="soft-panel">
        <p className="eyebrow">Privacy</p>
        <h1 className="section-title">Privacy policy for Ommogle - Replica.</h1>
        <p className="section-copy">
          This project keeps biometric-style processing local to the browser and
          stores only the minimum score summary needed to run the app.
        </p>
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <article className="prose-card">
          <h2>What we store</h2>
          <p>
            We store guest or profile handles, match outcomes, leaderboard
            ratings, age gate timestamps, recent scan summaries, and basic room
            or queue state needed to make the arena function.
          </p>
          <p>
            The face landmark analysis itself runs on-device in the browser. The
            app saves metric summaries such as symmetry, structure, and overall
            score, not raw face templates.
          </p>
        </article>
        <article className="prose-card">
          <h2>What we do not store</h2>
          <p>
            Ommogle - Replica does not record live calls in this build and does not keep
            full video archives of arena sessions. Live media is peer-to-peer
            browser traffic used only while a duel is active.
          </p>
          <p>
            If you decide to extend the app with moderation captures later, make
            sure you update this page and add storage policies to match.
          </p>
        </article>
        <article className="prose-card">
          <h2>Retention</h2>
          <p>
            Profiles and match history remain until deletion. Guest sessions can
            be claimed into a permanent account or pruned operationally when no
            longer needed.
          </p>
        </article>
        <article className="prose-card">
          <h2>Controls</h2>
          <p>
            For privacy choices and sensitive use limits, visit{" "}
            <Link href="/privacy/choices" className="underline">
              privacy choices
            </Link>
            .
          </p>
        </article>
      </section>
    </div>
  );
}
