"use client";

import {
  FaceLandmarker,
  FilesetResolver,
} from "@mediapipe/tasks-vision";
import {
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useGuestSession } from "@/hooks/use-guest-session";
import { buildFaceMetrics } from "@/lib/face-metrics";
import { setLastScanId } from "@/lib/browser-session";
import type { FaceMetricBreakdown } from "@/lib/types";
import { buttonVariants } from "@/components/ui/button";

type PreviewState = {
  overallScore: number;
  verdict: string;
  metrics: FaceMetricBreakdown;
};

export function ScanExperience() {
  const { guest, loading } = useGuestSession();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastUiRef = useRef(0);

  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [status, setStatus] = useState("Camera idle.");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const metrics = useMemo(() => {
    if (!preview) {
      return [];
    }

    return [
      ["Symmetry", `${preview.metrics.symmetry.toFixed(1)}`],
      ["Structure", `${preview.metrics.structure.toFixed(1)}`],
      ["Harmony", `${preview.metrics.harmony.toFixed(1)}`],
      ["Presence", `${preview.metrics.presence.toFixed(1)}`],
      ["Eye tilt", `${preview.metrics.eyeTilt.toFixed(1)}°`],
      ["Jaw ratio", preview.metrics.jawRatio.toFixed(2)],
    ];
  }, [preview]);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }

      landmarkerRef.current?.close();
    };
  }, []);

  async function loadLandmarker() {
    if (landmarkerRef.current) {
      return landmarkerRef.current;
    }

    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm",
    );

    landmarkerRef.current = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      },
      outputFaceBlendshapes: false,
      runningMode: "VIDEO",
      numFaces: 1,
    });

    return landmarkerRef.current;
  }

  function stopCamera() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setStatus("Camera idle.");
  }

  async function startCamera() {
    try {
      setBusy(true);
      setError(null);
      setSavedMessage(null);
      setStatus("Opening camera...");

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const landmarker = await loadLandmarker();
      setStatus("Tracking face landmarks...");

      const loop = () => {
        const video = videoRef.current;
        if (!video || video.readyState < 2) {
          rafRef.current = requestAnimationFrame(loop);
          return;
        }

        const result = landmarker.detectForVideo(video, performance.now());
        const landmarks = result.faceLandmarks?.[0];

        if (!landmarks) {
          setStatus("No face detected yet. Center your camera.");
          rafRef.current = requestAnimationFrame(loop);
          return;
        }

        const nextPreview = buildFaceMetrics(landmarks);
        if (performance.now() - lastUiRef.current > 250) {
          lastUiRef.current = performance.now();
          startTransition(() => {
            setPreview(nextPreview);
            setStatus("Live scan locked in.");
          });
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to start the camera.",
      );
      setStatus("Camera blocked.");
    } finally {
      setBusy(false);
    }
  }

  async function saveScan() {
    if (!guest?.sessionToken || !preview) {
      setError("A guest session and an active preview are required before saving.");
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSavedMessage(null);

      const response = await fetch("/api/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          guestToken: guest.sessionToken,
          overallScore: preview.overallScore,
          verdict: preview.verdict,
          metrics: preview.metrics,
        }),
      });

      const data = (await response.json()) as {
        scan?: { id: string };
        error?: string;
      };

      if (!response.ok || !data.scan) {
        throw new Error(data.error ?? "Unable to save scan.");
      }

      setLastScanId(data.scan.id);
      setSavedMessage("Scan saved. Arena matchmaking can use it immediately.");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to save scan.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="soft-panel">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="eyebrow">Live camera feed</p>
            <p className="mt-3 text-lg text-[var(--muted)]">{status}</p>
          </div>
          <div className="rounded-full border border-[var(--line)] px-4 py-2 text-xs uppercase tracking-[0.22em] text-[var(--muted)]">
            {loading ? "Loading guest" : guest ? guest.displayName : "Guest missing"}
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-[1.6rem] border border-[var(--line)] bg-[var(--ink)] p-3">
          <video
            ref={videoRef}
            className="aspect-[4/5] w-full rounded-[1.2rem] bg-black object-cover"
            autoPlay
            muted
            playsInline
          />
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void startCamera()}
            disabled={busy}
            className={buttonVariants({ variant: "primary", size: "md" })}
          >
            {busy ? "Opening..." : "Start camera"}
          </button>
          <button
            type="button"
            onClick={saveScan}
            disabled={!preview || saving}
            className={buttonVariants({ variant: "secondary", size: "md" })}
          >
            {saving ? "Saving..." : "Save scan"}
          </button>
          <button
            type="button"
            onClick={stopCamera}
            className={buttonVariants({ variant: "ghost", size: "md" })}
          >
            Stop
          </button>
        </div>
        {error ? <p className="mt-4 text-sm text-[var(--danger)]">{error}</p> : null}
        {savedMessage ? (
          <p className="mt-4 text-sm text-[var(--teal)]">{savedMessage}</p>
        ) : null}
      </div>

      <div className="soft-panel">
        <p className="eyebrow">Geometry readout</p>
        <div className="mt-5 rounded-[1.6rem] border border-[var(--line)] bg-[var(--paper)] p-5">
          <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted)]">
            Overall score
          </p>
          <div className="mt-3 flex items-end gap-4">
            <span className="text-6xl font-black tracking-[-0.06em]">
              {preview ? preview.overallScore.toFixed(1) : "--"}
            </span>
            <span className="pb-2 text-sm uppercase tracking-[0.18em] text-[var(--muted)]">
              {preview?.verdict ?? "Waiting for face lock"}
            </span>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {metrics.length === 0 ? (
            <div className="rounded-[1.3rem] border border-dashed border-[var(--line)] p-4 text-sm leading-7 text-[var(--muted)] sm:col-span-2">
              Start the camera and keep your face centered. The panel will fill
              with live geometry metrics as soon as the landmark model locks in.
            </div>
          ) : (
            metrics.map(([label, value]) => (
              <div key={label} className="stat-card min-h-0 bg-[var(--paper)]">
                <span className="stat-label">{label}</span>
                <strong className="text-2xl">{value}</strong>
              </div>
            ))
          )}
        </div>

        <div className="mt-5 rounded-[1.3rem] border border-[var(--teal-line)] bg-[linear-gradient(180deg,rgba(13,138,121,0.06),rgba(255,255,255,0.92))] p-4 text-sm leading-7 text-[var(--muted)]">
          Scores are for gameplay flavor and ladder comparison inside the app.
          They come from local landmark geometry, not from a remote faceprint or
          stored video archive.
        </div>
      </div>
    </section>
  );
}
