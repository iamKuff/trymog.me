"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { getLastScanId, setLastMatchId } from "@/lib/browser-session";
import type { MatchRecord } from "@/lib/types";
import { useGuestSession } from "@/hooks/use-guest-session";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type MatchEnvelope = {
  match: MatchRecord & Record<string, unknown>;
  slot: "a" | "b" | null;
};

export function ArenaExperience() {
  const { guest, loading } = useGuestSession();
  const [profile, setProfile] = useState<{
    label: string;
    rating: number;
    scanScore: number | null;
    worldRank: number | null;
  } | null>(null);
  const [queueId, setQueueId] = useState<string | null>(null);
  const [createdRoomCode, setCreatedRoomCode] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState("");
  const [activeMatch, setActiveMatch] = useState<MatchEnvelope | null>(null);
  const [status, setStatus] = useState("Ready for a fresh duel.");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reportReason, setReportReason] = useState("Harassment");

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const offerSentRef = useRef(false);
  const lastSignalIdRef = useRef(0);

  const scanId = useMemo(() => getLastScanId(), []);
  const activeSlot = activeMatch?.slot ?? null;

  useEffect(() => {
    return () => {
      peerRef.current?.close();
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      remoteStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    async function loadProfile() {
      if (!guest?.sessionToken) {
        return;
      }

      const response = await fetch(
        `/api/profile?guestToken=${encodeURIComponent(guest.sessionToken)}`,
        { cache: "no-store" },
      );
      const data = (await response.json()) as {
        profile?: {
          label: string;
          rating: number;
          scanScore: number | null;
          worldRank: number | null;
        };
      };
      setProfile(data.profile ?? null);
    }

    void loadProfile();
  }, [guest?.sessionToken]);

  useEffect(() => {
    if (!queueId || !guest?.sessionToken) {
      return;
    }

    const interval = window.setInterval(async () => {
      const response = await fetch(
        `/api/match?queueId=${queueId}&guestToken=${encodeURIComponent(guest.sessionToken)}`,
        { cache: "no-store" },
      );
      const data = (await response.json()) as {
        match?: MatchEnvelope;
        slot?: "a" | "b" | null;
      };

      if (data.match?.match?.id) {
        setActiveMatch({
          match: data.match.match,
          slot: data.slot ?? data.match.slot ?? "b",
        });
        setQueueId(null);
        setStatus("Opponent found. Initializing live duel.");
      }
    }, 3000);

    return () => window.clearInterval(interval);
  }, [guest?.sessionToken, queueId]);

  useEffect(() => {
    if (!createdRoomCode) {
      return;
    }

    const interval = window.setInterval(async () => {
      const roomResponse = await fetch(
        `/api/private-room?code=${encodeURIComponent(createdRoomCode)}`,
        {
          cache: "no-store",
        },
      );
      const roomData = (await roomResponse.json()) as {
        room?: { match_id?: string | null };
      };

      if (roomData.room?.match_id) {
        const matchResponse = await fetch(
          `/api/match?matchId=${roomData.room.match_id}&guestToken=${encodeURIComponent(
            guest?.sessionToken ?? "",
          )}`,
          { cache: "no-store" },
        );
        const matchData = (await matchResponse.json()) as MatchEnvelope;
        if (matchData.match?.id) {
          setActiveMatch({ match: matchData.match, slot: "a" });
          setStatus("Private room connected.");
        }
      }
    }, 3000);

    return () => window.clearInterval(interval);
  }, [createdRoomCode, guest?.sessionToken]);

  async function ensureLocalMedia() {
    if (localStreamRef.current) {
      return localStreamRef.current;
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    });

    localStreamRef.current = stream;
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
      await localVideoRef.current.play().catch(() => null);
    }

    return stream;
  }

  async function ensurePeer() {
    if (peerRef.current) {
      return peerRef.current;
    }

    const stream = await ensureLocalMedia();
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    remoteStreamRef.current = new MediaStream();
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
      await remoteVideoRef.current.play().catch(() => null);
    }

    stream.getTracks().forEach((track) => peer.addTrack(track, stream));

    peer.ontrack = (event) => {
      const [firstStream] = event.streams;
      if (firstStream && remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = firstStream;
        remoteVideoRef.current.play().catch(() => null);
      } else if (remoteStreamRef.current) {
        event.streams[0]?.getTracks().forEach((track) => {
          remoteStreamRef.current?.addTrack(track);
        });
      }
    };

    peer.onicecandidate = (event) => {
      if (!event.candidate || !activeMatch?.match?.id || !activeSlot) {
        return;
      }

      void fetch("/api/match/signal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          matchId: activeMatch.match.id,
          senderSlot: activeSlot,
          recipientSlot: activeSlot === "a" ? "b" : "a",
          signalType: "ice-candidate",
          payload: event.candidate.toJSON(),
        }),
      });
    };

    peer.onconnectionstatechange = () => {
      setStatus(`Connection state: ${peer.connectionState}.`);
    };

    peerRef.current = peer;
    return peer;
  }

  const createOffer = useEffectEvent(async () => {
    if (!activeMatch?.match?.id || !activeSlot) {
      return;
    }

    const peer = await ensurePeer();
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    offerSentRef.current = true;
    setStatus("Sending live room offer...");

    await fetch("/api/match/signal", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        matchId: activeMatch.match.id,
        senderSlot: activeSlot,
        recipientSlot: activeSlot === "a" ? "b" : "a",
        signalType: "offer",
        payload: offer,
      }),
    });
  });

  const handleSignal = useEffectEvent(async (
    signalType: string,
    payload: RTCSessionDescriptionInit | RTCIceCandidateInit,
  ) => {
    const peer = await ensurePeer();

    if (signalType === "offer") {
      await peer.setRemoteDescription(payload as RTCSessionDescriptionInit);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      await fetch("/api/match/signal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          matchId: activeMatch?.match.id,
          senderSlot: activeSlot,
          recipientSlot: activeSlot === "a" ? "b" : "a",
          signalType: "answer",
          payload: answer,
        }),
      });
      return;
    }

    if (signalType === "answer") {
      await peer.setRemoteDescription(payload as RTCSessionDescriptionInit);
      return;
    }

    if (signalType === "ice-candidate") {
      await peer.addIceCandidate(payload as RTCIceCandidateInit);
    }
  });

  useEffect(() => {
    if (!activeMatch?.match?.id || !activeSlot) {
      return;
    }

    setLastMatchId(activeMatch.match.id);
    lastSignalIdRef.current = 0;
    offerSentRef.current = false;

    const interval = window.setInterval(async () => {
      const response = await fetch(
        `/api/match/signal?matchId=${encodeURIComponent(
          activeMatch.match.id,
        )}&recipientSlot=${activeSlot}&afterId=${lastSignalIdRef.current}`,
        { cache: "no-store" },
      );
      const data = (await response.json()) as {
        signals?: Array<{
          id: number;
          signal_type: string;
          payload: RTCSessionDescriptionInit | RTCIceCandidateInit;
        }>;
      };

      const signals = data.signals ?? [];
      if (signals.length === 0) {
        return;
      }

      lastSignalIdRef.current = signals[signals.length - 1].id;

      for (const signal of signals) {
        await handleSignal(signal.signal_type, signal.payload);
      }
    }, 1200);

    return () => window.clearInterval(interval);
  }, [activeMatch?.match?.id, activeSlot]);

  useEffect(() => {
    if (!activeMatch?.match?.id || activeSlot !== "a") {
      return;
    }

    if (!localStreamRef.current || offerSentRef.current) {
      return;
    }

    void createOffer();
  }, [activeMatch?.match?.id, activeSlot]);

  async function startRankedQueue() {
    if (!guest?.sessionToken) {
      setError("Guest session not ready yet.");
      return;
    }

    if (!scanId) {
      setError("Run a saved lab scan before joining matchmaking.");
      return;
    }

    try {
      setBusy(true);
      setError(null);
      setStatus("Joining ranked queue...");

      const response = await fetch("/api/match", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          guestToken: guest.sessionToken,
          scanReportId: scanId,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        queueId?: string;
        matchId?: string;
        slot?: "a" | "b";
        match?: MatchRecord & Record<string, unknown>;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to queue.");
      }

      if (data.matchId && data.match) {
        setActiveMatch({
          match: data.match,
          slot: data.slot ?? "b",
        });
        setStatus("Opponent found. Initializing live duel.");
      } else {
        setQueueId(data.queueId ?? null);
        setStatus("You are in queue. Waiting for an opponent.");
      }
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to queue.");
    } finally {
      setBusy(false);
    }
  }

  async function createRoom() {
    if (!guest?.sessionToken) {
      setError("Guest session not ready yet.");
      return;
    }

    if (!scanId) {
      setError("Run a saved lab scan before creating a room.");
      return;
    }

    try {
      setBusy(true);
      setError(null);
      setStatus("Creating private room...");

      const response = await fetch("/api/private-room", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          guestToken: guest.sessionToken,
          scanReportId: scanId,
        }),
      });

      const data = (await response.json()) as {
        room?: { code: string };
        error?: string;
      };

      if (!response.ok || !data.room?.code) {
        throw new Error(data.error ?? "Unable to create room.");
      }

      setCreatedRoomCode(data.room.code);
      setStatus("Room created. Share the code and wait for your opponent.");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to create room.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function joinRoom() {
    if (!guest?.sessionToken) {
      setError("Guest session not ready yet.");
      return;
    }

    if (!scanId) {
      setError("Run a saved lab scan before joining a room.");
      return;
    }

    try {
      setBusy(true);
      setError(null);
      setStatus("Joining private room...");

      const response = await fetch("/api/private-room/join", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          guestToken: guest.sessionToken,
          code: joinCode,
          scanReportId: scanId,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        match?: MatchRecord & Record<string, unknown>;
        matchId?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Unable to join room.");
      }

      if (data.match) {
        setActiveMatch({
          match: data.match,
          slot: "b",
        });
      }

      setStatus("Room joined. Connecting media.");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to join room.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function leaveArena() {
    if (activeMatch?.match?.id) {
      await fetch("/api/match/abandon", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ matchId: activeMatch.match.id }),
      }).catch(() => null);
    }

    peerRef.current?.close();
    peerRef.current = null;
    offerSentRef.current = false;
    setActiveMatch(null);
    setQueueId(null);
    setCreatedRoomCode(null);
    setStatus("Arena reset. Ready for the next duel.");
  }

  async function submitReport() {
    if (!guest?.sessionToken || !activeMatch?.match?.id || !activeSlot) {
      return;
    }

    await fetch("/api/report", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        guestToken: guest.sessionToken,
        matchId: activeMatch.match.id,
        reportedSlot: activeSlot === "a" ? "b" : "a",
        reason: reportReason,
      }),
    });

    setStatus("Report submitted for review.");
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
      <div className="soft-panel">
        <p className="eyebrow">Entry state</p>
        <h2 className="section-title text-4xl">Queue up or build a room code.</h2>
        <p className="section-copy">
          This arena expects a recent saved scan first, then uses that report to
          seed ranking and match comparison.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="stat-card bg-[var(--paper)]">
            <span className="stat-label">Guest</span>
            <strong>{loading ? "Loading..." : guest?.displayName ?? "Unavailable"}</strong>
          </div>
          <div className="stat-card bg-[var(--paper)]">
            <span className="stat-label">Last scan</span>
            <strong>{scanId ? "Saved" : "Missing"}</strong>
          </div>
          <div className="stat-card bg-[var(--paper)]">
            <span className="stat-label">Rating</span>
            <strong>{profile?.rating ?? "--"}</strong>
          </div>
          <div className="stat-card bg-[var(--paper)]">
            <span className="stat-label">World rank</span>
            <strong>{profile?.worldRank ?? "--"}</strong>
          </div>
        </div>

        <div className="mt-6 grid gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void startRankedQueue()}
            className={buttonVariants({ variant: "primary", size: "lg" })}
          >
            {queueId ? "Queued..." : "Join ranked queue"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void createRoom()}
            className={buttonVariants({ variant: "secondary", size: "lg" })}
          >
            Create private room
          </button>
          <div className="rounded-[1.4rem] border border-[var(--line)] bg-[var(--paper)] p-4">
            <label className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">
              Join room code
            </label>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                value={joinCode}
                onChange={(event) => setJoinCode(event.target.value.toUpperCase())}
                className="h-12 flex-1 rounded-full border border-[var(--line)] bg-white px-5 text-sm uppercase tracking-[0.22em] outline-none"
                placeholder="ABC123"
              />
              <button
                type="button"
                onClick={() => void joinRoom()}
                disabled={busy || joinCode.trim().length < 4}
                className={buttonVariants({ variant: "ghost", size: "md" })}
              >
                Join room
              </button>
            </div>
          </div>
        </div>

        {createdRoomCode ? (
          <div className="mt-5 rounded-[1.4rem] border border-[var(--teal-line)] bg-[linear-gradient(180deg,rgba(13,138,121,0.08),rgba(255,255,255,0.92))] p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">
              Share this room code
            </p>
            <p className="mt-3 text-4xl font-black tracking-[0.24em] text-[var(--ink)]">
              {createdRoomCode}
            </p>
          </div>
        ) : null}

        <p className="mt-5 text-sm leading-7 text-[var(--muted)]">{status}</p>
        {error ? <p className="mt-2 text-sm text-[var(--danger)]">{error}</p> : null}
      </div>

      <div className="soft-panel">
        <p className="eyebrow">Live duel</p>
        {activeMatch?.match ? (
          <div className="mt-4 space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--ink)] p-3">
                <video
                  ref={localVideoRef}
                  className="aspect-[4/5] w-full rounded-[1.1rem] bg-black object-cover"
                  autoPlay
                  muted
                  playsInline
                />
              </div>
              <div className="overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--ink)] p-3">
                <video
                  ref={remoteVideoRef}
                  className="aspect-[4/5] w-full rounded-[1.1rem] bg-black object-cover"
                  autoPlay
                  playsInline
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="stat-card bg-[var(--paper)]">
                <span className="stat-label">{activeMatch.match.playerALabel}</span>
                <strong>
                  {activeMatch.match.playerAScore?.toFixed(1) ?? "--"} /{" "}
                  {activeMatch.match.playerARatingDelta >= 0 ? "+" : ""}
                  {activeMatch.match.playerARatingDelta}
                </strong>
              </div>
              <div className="stat-card bg-[var(--paper)]">
                <span className="stat-label">{activeMatch.match.playerBLabel}</span>
                <strong>
                  {activeMatch.match.playerBScore?.toFixed(1) ?? "--"} /{" "}
                  {activeMatch.match.playerBRatingDelta >= 0 ? "+" : ""}
                  {activeMatch.match.playerBRatingDelta}
                </strong>
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--paper)] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">
                Verdict
              </p>
              <p className="mt-3 text-2xl font-black tracking-[-0.04em]">
                {activeMatch.match.winnerSlot === "a"
                  ? `${activeMatch.match.playerALabel} takes it`
                  : activeMatch.match.winnerSlot === "b"
                    ? `${activeMatch.match.playerBLabel} takes it`
                    : "Draw"}
              </p>
              <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
                {activeMatch.match.summary}
              </p>
            </div>

            <div className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--paper)] p-4">
              <label className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--muted)]">
                Report opponent
              </label>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <select
                  value={reportReason}
                  onChange={(event) => setReportReason(event.target.value)}
                  className="h-12 flex-1 rounded-full border border-[var(--line)] bg-white px-5 text-sm outline-none"
                >
                  <option>Harassment</option>
                  <option>Explicit content</option>
                  <option>Spam</option>
                  <option>Camera spoofing</option>
                </select>
                <button
                  type="button"
                  onClick={() => void submitReport()}
                  className={cn(buttonVariants({ variant: "ghost", size: "md" }))}
                >
                  Submit report
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void leaveArena()}
              className={buttonVariants({ variant: "ghost", size: "md" })}
            >
              Leave duel
            </button>
          </div>
        ) : (
          <div className="mt-5 rounded-[1.5rem] border border-dashed border-[var(--line)] p-5 text-sm leading-7 text-[var(--muted)]">
            Start from the lab, save a scan, then queue ranked or join a room.
            When a match is active, this panel becomes the local and remote
            video arena with live signaling.
          </div>
        )}
      </div>
    </section>
  );
}
