import { ScanExperience } from "@/components/scan-experience";

export default function LabPage() {
  return (
    <div className="grid gap-6">
      <section className="soft-panel">
        <p className="eyebrow">Lab</p>
        <h1 className="section-title">Run a fresh solo scan before you fight.</h1>
        <p className="section-copy">
          The scan runs locally in your browser with MediaPipe landmarks. We
          only persist the score summary and the metric breakdown needed for the
          ladder and match comparisons.
        </p>
      </section>
      <ScanExperience />
    </div>
  );
}
