export default function PrivacyChoicesPage() {
  return (
    <div className="grid gap-6">
      <section className="soft-panel">
        <p className="eyebrow">Privacy choices</p>
        <h1 className="section-title">Sensitive data is limited to product operation.</h1>
        <p className="section-copy">
          This page explains how Ommogle - Replica should handle score summaries and any
          future moderation evidence if you expand the platform.
        </p>
      </section>
      <article className="prose-card">
        <h2>Current stance</h2>
        <p>
          The shipped build limits scan-derived data to the gameplay and
          leaderboard features you requested. No ad-tech profile is built around
          those measurements.
        </p>
        <p>
          If you later add analytics, payment, or moderation subsystems, mirror
          those changes here and in the privacy policy so the app remains
          aligned with actual behavior.
        </p>
      </article>
    </div>
  );
}
