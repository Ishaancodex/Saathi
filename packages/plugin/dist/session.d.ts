/**
 * Persists the chat session id in localStorage (24h inactivity TTL) so it
 * survives page reloads instead of being a fresh UUID per mount. Falls back
 * to an in-memory-only id if localStorage is unavailable (Safari private
 * mode, a host app with no window, etc.) — must never throw or break the
 * host app.
 */
export declare function getOrCreateSessionId(): string;
/** Bumps the session's last-active timestamp so its TTL doesn't expire mid-conversation. */
export declare function touchSession(sessionId: string): void;
