export default function TermsPage() {
  return (
    <div className="grid gap-6">
      <section className="soft-panel">
        <p className="eyebrow">Terms</p>
        <h1 className="section-title">Terms of use for Ommogle - Replica.</h1>
        <p className="section-copy">
          This arena is for adults only. Respectful conduct, local-law
          compliance, and honest use of the camera flow are required.
        </p>
      </section>
      <article className="grid gap-4 lg:grid-cols-2">
        <div className="prose-card">
          <h2>Access rules</h2>
          <p>
            Users must be 18 or older to enter live rooms or ranked matches. By
            using the service, you affirm that you meet that age threshold.
          </p>
          <p>
            Manipulating scan outputs, spoofing identity, or using bots to farm
            ladder points is prohibited.
          </p>
        </div>
        <div className="prose-card">
          <h2>Live behavior</h2>
          <p>
            Live video features are intended for direct 1v1 use. Harassment,
            non-consensual imagery, or illegal conduct should be reported and
            may lead to suspension or permanent removal.
          </p>
        </div>
      </article>
    </div>
  );
}
