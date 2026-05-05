import { randomUUID } from "node:crypto";
import { HANDLE_ADJECTIVES, HANDLE_NOUNS } from "@/lib/constants";
import { eloDelta, resolveMatch } from "@/lib/rating";
import { createAdminClient, getUserFromRequest } from "@/lib/supabase/admin";
import type {
  EntrantKind,
  FaceMetricBreakdown,
  GuestSession,
  LeaderboardEntry,
  MatchRecord,
} from "@/lib/types";

type Identity =
  | {
      kind: "profile";
      id: string;
      label: string;
      rating: number;
      scanScore: number | null;
      scanReportId: string | null;
      headline: string | null;
    }
  | {
      kind: "guest";
      id: string;
      sessionToken: string;
      label: string;
      rating: number;
      scanScore: number | null;
      scanReportId: string | null;
      headline: string | null;
    };

function isoIn(hours: number) {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

function nowIso() {
  return new Date().toISOString();
}

function mapGuestSession(row: Record<string, unknown>): GuestSession {
  return {
    id: String(row.id),
    sessionToken: String(row.session_token),
    username: String(row.username),
    displayName: String(row.display_name),
    headline:
      typeof row.headline === "string" && row.headline.length > 0
        ? row.headline
        : null,
    rankPoints: Number(row.rank_points ?? 1200),
    wins: Number(row.wins ?? 0),
    losses: Number(row.losses ?? 0),
    streak: Number(row.streak ?? 0),
    bestStreak: Number(row.best_streak ?? 0),
    ageAcknowledgedAt:
      typeof row.age_acknowledged_at === "string" ? row.age_acknowledged_at : null,
    verifiedUntil:
      typeof row.verified_until === "string" ? row.verified_until : null,
    scanScore:
      typeof row.scan_score === "number"
        ? row.scan_score
        : typeof row.scan_score === "string"
          ? Number(row.scan_score)
          : null,
    latestScanMetrics:
      typeof row.latest_scan_metrics === "object" && row.latest_scan_metrics
        ? (row.latest_scan_metrics as FaceMetricBreakdown)
        : null,
  };
}

function mapMatch(row: Record<string, unknown>): MatchRecord {
  return {
    id: String(row.id),
    mode: row.mode === "private" ? "private" : "ranked",
    state:
      row.state === "waiting" ||
      row.state === "live" ||
      row.state === "completed" ||
      row.state === "abandoned" ||
      row.state === "cancelled"
        ? row.state
        : "matched",
    roomCode: typeof row.room_code === "string" ? row.room_code : null,
    winnerSlot:
      row.winner_slot === "a" || row.winner_slot === "b" ? row.winner_slot : null,
    summary: typeof row.summary === "string" ? row.summary : null,
    playerALabel: String(row.player_a_label ?? "Player A"),
    playerAScore:
      typeof row.player_a_score === "number"
        ? row.player_a_score
        : typeof row.player_a_score === "string"
          ? Number(row.player_a_score)
          : null,
    playerARatingDelta: Number(row.player_a_rating_delta ?? 0),
    playerBLabel: String(row.player_b_label ?? "Player B"),
    playerBScore:
      typeof row.player_b_score === "number"
        ? row.player_b_score
        : typeof row.player_b_score === "string"
          ? Number(row.player_b_score)
          : null,
    playerBRatingDelta: Number(row.player_b_rating_delta ?? 0),
  };
}

async function generateHandle() {
  const adjective =
    HANDLE_ADJECTIVES[Math.floor(Math.random() * HANDLE_ADJECTIVES.length)];
  const noun = HANDLE_NOUNS[Math.floor(Math.random() * HANDLE_NOUNS.length)];
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${adjective}${noun}${suffix}`;
}

async function uniqueHandle() {
  const supabase = createAdminClient();

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = await generateHandle();
    const [profileCheck, guestCheck] = await Promise.all([
      supabase.from("profiles").select("id").eq("username", candidate).maybeSingle(),
      supabase
        .from("guest_sessions")
        .select("id")
        .eq("username", candidate)
        .maybeSingle(),
    ]);

    if (!profileCheck.data && !guestCheck.data) {
      return candidate;
    }
  }

  return `challenger${Date.now().toString().slice(-6)}`;
}

async function fetchProfileIdentity(profileId: string): Promise<Identity | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .maybeSingle();

  if (!data) {
    return null;
  }

  return {
    kind: "profile",
    id: String(data.id),
    label: String(data.display_name ?? data.username ?? "Challenger"),
    rating: Number(data.rank_points ?? 1200),
    scanScore:
      typeof data.scan_score === "number"
        ? data.scan_score
        : typeof data.scan_score === "string"
          ? Number(data.scan_score)
          : null,
    scanReportId: null,
    headline: typeof data.headline === "string" ? data.headline : null,
  };
}

async function fetchGuestIdentity(guestToken: string): Promise<Identity | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("guest_sessions")
    .select("*")
    .eq("session_token", guestToken)
    .maybeSingle();

  if (!data) {
    return null;
  }

  return {
    kind: "guest",
    id: String(data.id),
    sessionToken: String(data.session_token),
    label: String(data.display_name ?? data.username ?? "Guest"),
    rating: Number(data.rank_points ?? 1200),
    scanScore:
      typeof data.scan_score === "number"
        ? data.scan_score
        : typeof data.scan_score === "string"
          ? Number(data.scan_score)
          : null,
    scanReportId: null,
    headline: typeof data.headline === "string" ? data.headline : null,
  };
}

export async function resolveIdentity(request: Request, guestToken?: string | null) {
  const user = await getUserFromRequest(request);

  if (user) {
    return fetchProfileIdentity(user.id);
  }

  if (guestToken) {
    return fetchGuestIdentity(guestToken);
  }

  return null;
}

async function fetchScanScore(scanReportId: string | null, fallback: number | null) {
  if (!scanReportId) {
    return fallback;
  }

  const supabase = createAdminClient();
  const { data } = await supabase
    .from("scan_reports")
    .select("overall_score")
    .eq("id", scanReportId)
    .maybeSingle();

  if (!data?.overall_score) {
    return fallback;
  }

  return typeof data.overall_score === "number"
    ? data.overall_score
    : Number(data.overall_score);
}

async function updateEntrantStats(
  entrant: Identity,
  patch: Record<string, unknown>,
) {
  const supabase = createAdminClient();
  const table = entrant.kind === "profile" ? "profiles" : "guest_sessions";

  await supabase
    .from(table)
    .update({
      ...patch,
      updated_at: nowIso(),
      last_seen_at: nowIso(),
    })
    .eq("id", entrant.id);
}

async function worldRank(rankPoints: number, scanScore: number | null) {
  const supabase = createAdminClient();
  const higher = await supabase
    .from("public_leaderboard")
    .select("id", { head: true, count: "exact" })
    .gt("rank_points", rankPoints);

  const tied = scanScore
    ? await supabase
        .from("public_leaderboard")
        .select("id", { head: true, count: "exact" })
        .eq("rank_points", rankPoints)
        .gt("scan_score", scanScore)
    : { count: 0 };

  return 1 + Number(higher.count ?? 0) + Number(tied.count ?? 0);
}

function sameEntrant(
  left: { entrant_kind: EntrantKind; profile_id: string | null; guest_session_id: string | null },
  right: Identity,
) {
  if (left.entrant_kind !== right.kind) {
    return false;
  }

  return right.kind === "profile"
    ? left.profile_id === right.id
    : left.guest_session_id === right.id;
}

async function applyMatchOutcome(
  playerA: Identity,
  playerB: Identity,
  playerAScore: number,
  playerBScore: number,
) {
  const outcome = resolveMatch(playerAScore, playerBScore);
  const deltaA = eloDelta(playerA.rating, playerB.rating, outcome.playerAResult);
  const deltaB = eloDelta(playerB.rating, playerA.rating, outcome.playerBResult);
  const ratingAfterA = playerA.rating + deltaA;
  const ratingAfterB = playerB.rating + deltaB;

  const nextWinsA = outcome.playerAResult === 1 ? 1 : 0;
  const nextWinsB = outcome.playerBResult === 1 ? 1 : 0;
  const nextLossesA = outcome.playerAResult === 0 ? 1 : 0;
  const nextLossesB = outcome.playerBResult === 0 ? 1 : 0;

  const supabase = createAdminClient();
  const tableA = playerA.kind === "profile" ? "profiles" : "guest_sessions";
  const tableB = playerB.kind === "profile" ? "profiles" : "guest_sessions";

  const [rowA, rowB] = await Promise.all([
    supabase.from(tableA).select("*").eq("id", playerA.id).maybeSingle(),
    supabase.from(tableB).select("*").eq("id", playerB.id).maybeSingle(),
  ]);

  if (rowA.data) {
    const currentStreak =
      outcome.playerAResult === 1 ? Number(rowA.data.streak ?? 0) + 1 : 0;
    await supabase
      .from(tableA)
      .update({
        wins: Number(rowA.data.wins ?? 0) + nextWinsA,
        losses: Number(rowA.data.losses ?? 0) + nextLossesA,
        draws: Number(rowA.data.draws ?? 0) + (outcome.playerAResult === 0.5 ? 1 : 0),
        streak: currentStreak,
        best_streak: Math.max(Number(rowA.data.best_streak ?? 0), currentStreak),
        rank_points: ratingAfterA,
        updated_at: nowIso(),
      })
      .eq("id", playerA.id);
  }

  if (rowB.data) {
    const currentStreak =
      outcome.playerBResult === 1 ? Number(rowB.data.streak ?? 0) + 1 : 0;
    await supabase
      .from(tableB)
      .update({
        wins: Number(rowB.data.wins ?? 0) + nextWinsB,
        losses: Number(rowB.data.losses ?? 0) + nextLossesB,
        draws: Number(rowB.data.draws ?? 0) + (outcome.playerBResult === 0.5 ? 1 : 0),
        streak: currentStreak,
        best_streak: Math.max(Number(rowB.data.best_streak ?? 0), currentStreak),
        rank_points: ratingAfterB,
        updated_at: nowIso(),
      })
      .eq("id", playerB.id);
  }

  return {
    winnerSlot: outcome.winnerSlot,
    summary: outcome.summary,
    playerARatingDelta: deltaA,
    playerBRatingDelta: deltaB,
    playerARatingAfter: ratingAfterA,
    playerBRatingAfter: ratingAfterB,
  };
}

export async function ensureGuestSession({
  sessionToken,
  ageAcknowledged,
}: {
  sessionToken?: string | null;
  ageAcknowledged?: boolean;
}) {
  const supabase = createAdminClient();
  const token = sessionToken || randomUUID();
  const current = await supabase
    .from("guest_sessions")
    .select("*")
    .eq("session_token", token)
    .maybeSingle();

  if (current.data) {
    const patch: Record<string, unknown> = {
      last_seen_at: nowIso(),
      updated_at: nowIso(),
    };

    if (ageAcknowledged && !current.data.age_acknowledged_at) {
      patch.age_acknowledged_at = nowIso();
    }

    const { data } = await supabase
      .from("guest_sessions")
      .update(patch)
      .eq("session_token", token)
      .select("*")
      .maybeSingle();

    return mapGuestSession((data ?? current.data) as Record<string, unknown>);
  }

  const username = await uniqueHandle();
  const { data, error } = await supabase
    .from("guest_sessions")
    .insert({
      session_token: token,
      username,
      display_name: username,
      headline: "Guest contender",
      age_acknowledged_at: ageAcknowledged ? nowIso() : null,
      verified_until: null,
      last_seen_at: nowIso(),
      updated_at: nowIso(),
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapGuestSession(data as Record<string, unknown>);
}

export async function fetchActiveUsers() {
  const supabase = createAdminClient();
  const windowStart = new Date(Date.now() - 2 * 60 * 1000).toISOString();

  const [profiles, guests] = await Promise.all([
    supabase
      .from("profiles")
      .select("id", { head: true, count: "exact" })
      .gte("last_seen_at", windowStart),
    supabase
      .from("guest_sessions")
      .select("id", { head: true, count: "exact" })
      .gte("last_seen_at", windowStart),
  ]);

  return Number(profiles.count ?? 0) + Number(guests.count ?? 0);
}

export async function heartbeat(request: Request, guestToken?: string | null) {
  const identity = await resolveIdentity(request, guestToken);

  if (identity) {
    await updateEntrantStats(identity, { last_seen_at: nowIso() });
  } else if (guestToken) {
    await ensureGuestSession({ sessionToken: guestToken });
  }

  return fetchActiveUsers();
}

export async function fetchLeaderboard(limit = 50) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("public_leaderboard")
    .select("*")
    .order("rank_points", { ascending: false })
    .order("scan_score", { ascending: false, nullsFirst: false })
    .limit(limit);

  return (data ?? []).map((row) => ({
    id: String(row.id),
    handle: String(row.handle),
    displayName: String(row.display_name),
    entrantKind: row.entrant_kind === "profile" ? "profile" : "guest",
    rankPoints: Number(row.rank_points ?? 1200),
    wins: Number(row.wins ?? 0),
    losses: Number(row.losses ?? 0),
    streak: Number(row.streak ?? 0),
    scanScore:
      typeof row.scan_score === "number"
        ? row.scan_score
        : typeof row.scan_score === "string"
          ? Number(row.scan_score)
          : null,
    tagline: typeof row.tagline === "string" ? row.tagline : null,
  })) satisfies LeaderboardEntry[];
}

export async function saveScan(
  request: Request,
  body: {
    guestToken?: string | null;
    overallScore: number;
    verdict: string;
    metrics: FaceMetricBreakdown;
  },
) {
  const identity = await resolveIdentity(request, body.guestToken);

  if (!identity) {
    throw new Error("No active entrant.");
  }

  const supabase = createAdminClient();
  const insertPayload =
    identity.kind === "profile"
      ? ({
          entrant_kind: "profile",
          profile_id: identity.id,
          overall_score: body.overallScore,
          verdict: body.verdict,
          metrics: body.metrics,
        } as const)
      : ({
          entrant_kind: "guest",
          guest_session_id: identity.id,
          overall_score: body.overallScore,
          verdict: body.verdict,
          metrics: body.metrics,
        } as const);

  const insertQuery =
    identity.kind === "profile"
      ? supabase.from("scan_reports").insert({
          entrant_kind: insertPayload.entrant_kind,
          profile_id: insertPayload.profile_id,
          overall_score: insertPayload.overall_score,
          verdict: insertPayload.verdict,
          metrics: insertPayload.metrics,
        })
      : supabase.from("scan_reports").insert({
          entrant_kind: insertPayload.entrant_kind,
          guest_session_id: insertPayload.guest_session_id,
          overall_score: insertPayload.overall_score,
          verdict: insertPayload.verdict,
          metrics: insertPayload.metrics,
        });

  const { data, error } = await insertQuery.select("*").single();

  if (error) {
    throw error;
  }

  await updateEntrantStats(identity, {
    scan_score: body.overallScore,
    latest_scan_metrics: body.metrics,
    verified_until: isoIn(24),
  });

  return {
    id: String(data.id),
    overallScore: Number(data.overall_score),
    verdict: String(data.verdict),
    metrics: data.metrics as FaceMetricBreakdown,
    createdAt: String(data.created_at),
  };
}

async function createMatchRecord({
  mode,
  roomCode,
  playerA,
  playerB,
}: {
  mode: "ranked" | "private";
  roomCode?: string | null;
  playerA: Identity;
  playerB: Identity;
}) {
  const supabase = createAdminClient();
  const playerAScore = await fetchScanScore(playerA.scanReportId, playerA.scanScore ?? 60);
  const playerBScore = await fetchScanScore(playerB.scanReportId, playerB.scanScore ?? 60);
  const resolution = await applyMatchOutcome(playerA, playerB, playerAScore ?? 60, playerBScore ?? 60);

  const { data, error } = await supabase
    .from("matches")
    .insert({
      mode,
      state: "live",
      room_code: roomCode ?? null,
      player_a_kind: playerA.kind,
      player_a_profile_id: playerA.kind === "profile" ? playerA.id : null,
      player_a_guest_session_id: playerA.kind === "guest" ? playerA.id : null,
      player_a_scan_report_id: playerA.scanReportId,
      player_a_label: playerA.label,
      player_a_score: playerAScore,
      player_a_rating_before: playerA.rating,
      player_a_rating_after: resolution.playerARatingAfter,
      player_a_rating_delta: resolution.playerARatingDelta,
      player_b_kind: playerB.kind,
      player_b_profile_id: playerB.kind === "profile" ? playerB.id : null,
      player_b_guest_session_id: playerB.kind === "guest" ? playerB.id : null,
      player_b_scan_report_id: playerB.scanReportId,
      player_b_label: playerB.label,
      player_b_score: playerBScore,
      player_b_rating_before: playerB.rating,
      player_b_rating_after: resolution.playerBRatingAfter,
      player_b_rating_delta: resolution.playerBRatingDelta,
      winner_slot: resolution.winnerSlot,
      summary: resolution.summary,
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapMatch(data as Record<string, unknown>);
}

export async function queueRankedMatch(
  request: Request,
  body: {
    guestToken?: string | null;
    scanReportId?: string | null;
  },
) {
  const identity = await resolveIdentity(request, body.guestToken);

  if (!identity) {
    throw new Error("No entrant session found.");
  }

  identity.scanReportId = body.scanReportId ?? identity.scanReportId;

  const supabase = createAdminClient();

  const filters =
    identity.kind === "profile"
      ? { entrant_kind: "profile", profile_id: identity.id }
      : { entrant_kind: "guest", guest_session_id: identity.id };

  await supabase
    .from("match_queue")
    .delete()
    .match({
      ...filters,
      status: "waiting",
    });

  const inserted = await supabase
    .from("match_queue")
    .insert({
      entrant_kind: identity.kind,
      profile_id: identity.kind === "profile" ? identity.id : null,
      guest_session_id: identity.kind === "guest" ? identity.id : null,
      scan_report_id: identity.scanReportId,
      desired_mode: "ranked",
      status: "waiting",
    })
    .select("*")
    .single();

  if (inserted.error || !inserted.data) {
    throw inserted.error ?? new Error("Failed to join queue.");
  }

  const queueEntry = inserted.data;
  const waiting = await supabase
    .from("match_queue")
    .select("*")
    .eq("status", "waiting")
    .order("created_at", { ascending: true });

  const opponentRow = (waiting.data ?? []).find(
    (row) =>
      String(row.id) !== String(queueEntry.id) &&
      !sameEntrant(
        {
          entrant_kind: row.entrant_kind as EntrantKind,
          profile_id: row.profile_id,
          guest_session_id: row.guest_session_id,
        },
        identity,
      ),
  );

  if (!opponentRow) {
    return {
      queueId: String(queueEntry.id),
      matched: false,
    };
  }

  const opponentIdentity =
    opponentRow.entrant_kind === "profile"
      ? await fetchProfileIdentity(String(opponentRow.profile_id))
      : await fetchGuestIdentityById(String(opponentRow.guest_session_id));

  if (!opponentIdentity) {
    return {
      queueId: String(queueEntry.id),
      matched: false,
    };
  }

  opponentIdentity.scanReportId =
    typeof opponentRow.scan_report_id === "string" ? opponentRow.scan_report_id : null;

  const match = await createMatchRecord({
    mode: "ranked",
    playerA: opponentIdentity,
    playerB: identity,
  });

  await supabase
    .from("match_queue")
    .update({
      status: "matched",
      match_id: match.id,
      updated_at: nowIso(),
    })
    .in("id", [queueEntry.id, opponentRow.id]);

  return {
    queueId: String(queueEntry.id),
    matchId: match.id,
    slot: "b" as const,
    matched: true,
    match,
  };
}

async function fetchGuestIdentityById(guestId: string): Promise<Identity | null> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("guest_sessions")
    .select("*")
    .eq("id", guestId)
    .maybeSingle();

  if (!data) {
    return null;
  }

  return {
    kind: "guest",
    id: String(data.id),
    sessionToken: String(data.session_token),
    label: String(data.display_name ?? data.username ?? "Guest"),
    rating: Number(data.rank_points ?? 1200),
    scanScore:
      typeof data.scan_score === "number"
        ? data.scan_score
        : typeof data.scan_score === "string"
          ? Number(data.scan_score)
          : null,
    scanReportId: null,
    headline: typeof data.headline === "string" ? data.headline : null,
  };
}

export async function fetchQueueStatus(
  request: Request,
  queueId: string,
  guestToken?: string | null,
) {
  const identity = await resolveIdentity(request, guestToken);
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("match_queue")
    .select("*")
    .eq("id", queueId)
    .maybeSingle();

  if (!data) {
    return null;
  }

  if (data.match_id) {
    const match = await fetchMatchStatus(request, String(data.match_id), guestToken);
    return {
      status: String(data.status),
      queueId,
      match,
      slot: identity && match?.match ? inferSlot(match.match, identity) : null,
    };
  }

  return {
    status: String(data.status),
    queueId,
    match: null,
    slot: null,
  };
}

function inferSlot(match: MatchRecord & Record<string, unknown>, identity: Identity) {
  if (
    identity.kind === "profile" &&
    match.player_a_kind === "profile" &&
    match.player_a_profile_id === identity.id
  ) {
    return "a";
  }

  if (
    identity.kind === "guest" &&
    match.player_a_kind === "guest" &&
    match.player_a_guest_session_id === identity.id
  ) {
    return "a";
  }

  if (
    identity.kind === "profile" &&
    match.player_b_kind === "profile" &&
    match.player_b_profile_id === identity.id
  ) {
    return "b";
  }

  if (
    identity.kind === "guest" &&
    match.player_b_kind === "guest" &&
    match.player_b_guest_session_id === identity.id
  ) {
    return "b";
  }

  return null;
}

export async function createPrivateRoom(
  request: Request,
  body: {
    guestToken?: string | null;
    scanReportId?: string | null;
  },
) {
  const identity = await resolveIdentity(request, body.guestToken);

  if (!identity) {
    throw new Error("No entrant session found.");
  }

  const supabase = createAdminClient();
  identity.scanReportId = body.scanReportId ?? identity.scanReportId;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const insert = await supabase
      .from("private_rooms")
      .insert({
        code,
        host_kind: identity.kind,
        host_profile_id: identity.kind === "profile" ? identity.id : null,
        host_guest_session_id: identity.kind === "guest" ? identity.id : null,
        host_scan_report_id: identity.scanReportId,
        expires_at: isoIn(2),
      })
      .select("*")
      .maybeSingle();

    if (insert.data) {
      return insert.data;
    }
  }

  throw new Error("Could not generate a room code.");
}

export async function fetchPrivateRoom(code: string) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("private_rooms")
    .select("*")
    .eq("code", code.toUpperCase())
    .maybeSingle();

  return data;
}

export async function joinPrivateRoom(
  request: Request,
  body: {
    guestToken?: string | null;
    code: string;
    scanReportId?: string | null;
  },
) {
  const identity = await resolveIdentity(request, body.guestToken);

  if (!identity) {
    throw new Error("No entrant session found.");
  }

  const supabase = createAdminClient();
  identity.scanReportId = body.scanReportId ?? identity.scanReportId;

  const room = await fetchPrivateRoom(body.code);
  if (!room) {
    throw new Error("Room not found.");
  }

  if (room.match_id) {
    return {
      matchId: String(room.match_id),
      slot: "b" as const,
    };
  }

  const hostIdentity =
    room.host_kind === "profile"
      ? await fetchProfileIdentity(String(room.host_profile_id))
      : await fetchGuestIdentityById(String(room.host_guest_session_id));

  if (!hostIdentity) {
    throw new Error("Room host is no longer available.");
  }

  hostIdentity.scanReportId =
    typeof room.host_scan_report_id === "string" ? room.host_scan_report_id : null;

  const match = await createMatchRecord({
    mode: "private",
    roomCode: room.code,
    playerA: hostIdentity,
    playerB: identity,
  });

  await supabase
    .from("private_rooms")
    .update({
      guest_kind: identity.kind,
      guest_profile_id: identity.kind === "profile" ? identity.id : null,
      guest_guest_session_id: identity.kind === "guest" ? identity.id : null,
      guest_scan_report_id: identity.scanReportId,
      match_id: match.id,
      updated_at: nowIso(),
    })
    .eq("id", room.id);

  return {
    matchId: match.id,
    slot: "b" as const,
    match,
  };
}

export async function fetchMatchStatus(
  request: Request,
  matchId: string,
  guestToken?: string | null,
) {
  const identity = await resolveIdentity(request, guestToken);
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("matches")
    .select("*")
    .eq("id", matchId)
    .maybeSingle();

  if (!data) {
    return null;
  }

  const matchRecord = data as Record<string, unknown>;

  return {
    match: {
      ...matchRecord,
      ...mapMatch(matchRecord),
    },
    slot: identity ? inferSlot(matchRecord as MatchRecord & Record<string, unknown>, identity) : null,
  };
}

export async function abandonMatch(matchId: string) {
  const supabase = createAdminClient();
  await supabase
    .from("matches")
    .update({
      state: "abandoned",
    })
    .eq("id", matchId);
}

export async function sendSignal(body: {
  matchId: string;
  senderSlot: "a" | "b";
  recipientSlot: "a" | "b";
  signalType: string;
  payload: unknown;
}) {
  const supabase = createAdminClient();
  await supabase.from("match_signals").insert({
    match_id: body.matchId,
    sender_slot: body.senderSlot,
    recipient_slot: body.recipientSlot,
    signal_type: body.signalType,
    payload: body.payload,
  });
}

export async function listSignals(body: {
  matchId: string;
  recipientSlot: "a" | "b";
  afterId?: number;
}) {
  const supabase = createAdminClient();
  let query = supabase
    .from("match_signals")
    .select("*")
    .eq("match_id", body.matchId)
    .eq("recipient_slot", body.recipientSlot)
    .order("id", { ascending: true });

  if (body.afterId) {
    query = query.gt("id", body.afterId);
  }

  const { data } = await query;
  return data ?? [];
}

export async function reportMatch(
  request: Request,
  body: {
    guestToken?: string | null;
    matchId: string;
    reportedSlot: "a" | "b";
    reason: string;
    details?: string;
  },
) {
  const identity = await resolveIdentity(request, body.guestToken);

  if (!identity) {
    throw new Error("No active entrant.");
  }

  const supabase = createAdminClient();
  await supabase.from("reports").insert({
    match_id: body.matchId,
    reporter_kind: identity.kind,
    reporter_profile_id: identity.kind === "profile" ? identity.id : null,
    reporter_guest_session_id: identity.kind === "guest" ? identity.id : null,
    reported_slot: body.reportedSlot,
    reason: body.reason,
    details: body.details ?? null,
  });
}

export async function fetchProfileSummary(
  request: Request,
  guestToken?: string | null,
) {
  const identity = await resolveIdentity(request, guestToken);

  if (!identity) {
    return null;
  }

  return {
    kind: identity.kind,
    id: identity.id,
    label: identity.label,
    rating: identity.rating,
    scanScore: identity.scanScore,
    worldRank: await worldRank(identity.rating, identity.scanScore),
  };
}

export async function claimGuestProgress(request: Request, guestToken?: string | null) {
  const user = await getUserFromRequest(request);

  if (!user) {
    throw new Error("You must be signed in to claim a guest run.");
  }

  if (!guestToken) {
    throw new Error("Guest token missing.");
  }

  const supabase = createAdminClient();
  const [profileResult, guestResult] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("guest_sessions")
      .select("*")
      .eq("session_token", guestToken)
      .maybeSingle(),
  ]);

  if (!profileResult.data || !guestResult.data) {
    throw new Error("Unable to load claim state.");
  }

  const profile = profileResult.data;
  const guest = guestResult.data;

  const mergedRating = Math.max(Number(profile.rank_points ?? 1200), Number(guest.rank_points ?? 1200));
  const mergedScore = Math.max(
    Number(profile.scan_score ?? 0),
    Number(guest.scan_score ?? 0),
  );

  await supabase
    .from("profiles")
    .update({
      display_name: profile.display_name ?? guest.display_name,
      username: profile.username ?? guest.username,
      headline: profile.headline ?? guest.headline,
      rank_points: mergedRating,
      wins: Number(profile.wins ?? 0) + Number(guest.wins ?? 0),
      losses: Number(profile.losses ?? 0) + Number(guest.losses ?? 0),
      draws: Number(profile.draws ?? 0) + Number(guest.draws ?? 0),
      best_streak: Math.max(
        Number(profile.best_streak ?? 0),
        Number(guest.best_streak ?? 0),
      ),
      scan_score: mergedScore || null,
      latest_scan_metrics: guest.latest_scan_metrics ?? profile.latest_scan_metrics,
      age_acknowledged_at: profile.age_acknowledged_at ?? guest.age_acknowledged_at,
      updated_at: nowIso(),
    })
    .eq("id", user.id);

  await supabase
    .from("guest_sessions")
    .update({
      claimed_by: user.id,
      updated_at: nowIso(),
    })
    .eq("id", guest.id);

  return fetchProfileSummary(request, guestToken);
}
