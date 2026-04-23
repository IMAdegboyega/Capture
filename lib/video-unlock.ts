/**
 * Persists short-lived "video unlock" JWTs returned by
 * POST /api/videos/{id}/verify-password. Stored in sessionStorage so the
 * unlock disappears when the tab closes — friendlier for shared computers.
 */

const KEY_PREFIX = "video-unlock:";

function safeStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function getVideoUnlockToken(videoId: string): string | null {
  const s = safeStorage();
  return s ? s.getItem(KEY_PREFIX + videoId) : null;
}

export function setVideoUnlockToken(videoId: string, token: string): void {
  const s = safeStorage();
  if (s) s.setItem(KEY_PREFIX + videoId, token);
}

export function clearVideoUnlockToken(videoId: string): void {
  const s = safeStorage();
  if (s) s.removeItem(KEY_PREFIX + videoId);
}
