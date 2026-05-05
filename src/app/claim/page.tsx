import { ClaimCard } from "@/components/claim-card";

export default function ClaimPage() {
  return (
    <div className="grid gap-6">
      <section className="soft-panel">
        <p className="eyebrow">Claim rank</p>
        <h1 className="section-title">Move guest progress into a permanent profile.</h1>
        <p className="section-copy">
          Guest play is first-class, but permanent accounts let you keep your
          handle and build a longer ladder history. Google claim support is
          wired in and can be enabled once the OAuth provider is configured.
        </p>
      </section>
      <ClaimCard />
    </div>
  );
}
