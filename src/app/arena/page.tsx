import { ArenaExperience } from "@/components/arena-experience";

export default function ArenaPage() {
  return (
    <div className="grid gap-6">
      <section className="soft-panel">
        <p className="eyebrow">Arena</p>
        <h1 className="section-title">Ranked matchmaking and private room duels.</h1>
        <p className="section-copy">
          Queue up with your latest scan, or hand a room code to a friend and
          run a clean 1v1 session with built-in browser video signaling.
        </p>
      </section>
      <ArenaExperience />
    </div>
  );
}
