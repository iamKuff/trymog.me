export default function TakedownPage() {
  return (
    <div className="grid gap-6">
      <section className="soft-panel">
        <p className="eyebrow">Takedown</p>
        <h1 className="section-title">Non-consensual or infringing content report.</h1>
        <p className="section-copy">
          Use the in-product report flow for match incidents, and keep this page
          for copyright or intimate-image takedown requests if you extend the
          platform publicly.
        </p>
      </section>
      <article className="prose-card">
        <h2>What to include</h2>
        <p>
          Provide the room or match identifier, what happened, who is affected,
          and a reliable contact method. If you deploy moderation storage later,
          you can route uploaded evidence into a private bucket from this page.
        </p>
      </article>
    </div>
  );
}
