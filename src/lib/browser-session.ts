export const AGE_ACK_KEY = "ommogle_replica_age_ack";
export const GUEST_TOKEN_KEY = "ommogle_replica_guest_token";
export const LAST_SCAN_ID_KEY = "ommogle_replica_last_scan_id";
export const LAST_MATCH_ID_KEY = "ommogle_replica_last_match_id";

export function getGuestToken() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(GUEST_TOKEN_KEY);
}

export function setGuestToken(token: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(GUEST_TOKEN_KEY, token);
}

export function setLastScanId(scanId: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(LAST_SCAN_ID_KEY, scanId);
}

export function getLastScanId() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(LAST_SCAN_ID_KEY);
}

export function setLastMatchId(matchId: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(LAST_MATCH_ID_KEY, matchId);
}

export function getLastMatchId() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(LAST_MATCH_ID_KEY);
}
