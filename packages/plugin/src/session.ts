const STORAGE_KEY = 'ask-saathi-session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24h of inactivity starts a new session

interface StoredSession {
  id: string;
  lastActiveAt: number;
}

function generateId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/**
 * Persists the chat session id in localStorage (24h inactivity TTL) so it
 * survives page reloads instead of being a fresh UUID per mount. Falls back
 * to an in-memory-only id if localStorage is unavailable (Safari private
 * mode, a host app with no window, etc.) — must never throw or break the
 * host app.
 */
export function getOrCreateSessionId(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const stored = JSON.parse(raw) as StoredSession;
      if (stored?.id && Date.now() - stored.lastActiveAt < SESSION_TTL_MS) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: stored.id, lastActiveAt: Date.now() }));
        return stored.id;
      }
    }
  } catch {
    // localStorage unavailable — fall through to a fresh in-memory-only id.
  }

  const id = generateId();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id, lastActiveAt: Date.now() } satisfies StoredSession));
  } catch {
    // Best-effort persistence only.
  }
  return id;
}

/** Bumps the session's last-active timestamp so its TTL doesn't expire mid-conversation. */
export function touchSession(sessionId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: sessionId, lastActiveAt: Date.now() } satisfies StoredSession));
  } catch {
    // Best-effort only.
  }
}
