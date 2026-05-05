export type EntrantKind = "guest" | "profile";
export type MatchMode = "ranked" | "private";
export type MatchState =
  | "waiting"
  | "matched"
  | "live"
  | "completed"
  | "abandoned"
  | "cancelled";

export interface Point3D {
  x: number;
  y: number;
  z?: number;
}

export interface FaceMetricBreakdown {
  symmetry: number;
  structure: number;
  harmony: number;
  presence: number;
  widthRatio: number;
  jawRatio: number;
  eyeTilt: number;
}

export interface GuestSession {
  id: string;
  sessionToken: string;
  username: string;
  displayName: string;
  headline: string | null;
  rankPoints: number;
  wins: number;
  losses: number;
  streak: number;
  bestStreak: number;
  ageAcknowledgedAt: string | null;
  verifiedUntil: string | null;
  scanScore: number | null;
  latestScanMetrics: FaceMetricBreakdown | null;
}

export interface ScanReport {
  id: string;
  overallScore: number;
  verdict: string;
  metrics: FaceMetricBreakdown;
  createdAt: string;
}

export interface LeaderboardEntry {
  id: string;
  handle: string;
  displayName: string;
  entrantKind: EntrantKind;
  rankPoints: number;
  wins: number;
  losses: number;
  streak: number;
  scanScore: number | null;
  tagline: string | null;
}

export interface MatchRecord {
  id: string;
  mode: MatchMode;
  state: MatchState;
  roomCode: string | null;
  winnerSlot: "a" | "b" | null;
  summary: string | null;
  playerALabel: string;
  playerAScore: number | null;
  playerARatingDelta: number;
  playerBLabel: string;
  playerBScore: number | null;
  playerBRatingDelta: number;
}
