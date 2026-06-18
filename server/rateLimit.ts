/**
 * In-memory rate limiter for the beta sign-up endpoint.
 * Limits submissions per IP address to prevent abuse.
 * 
 * Note: This is an in-memory store, so it resets on server restart.
 * For a production system with multiple instances, use Redis instead.
 */

interface RateLimitEntry {
  count: number;
  firstAttempt: number;
}

const store = new Map<string, RateLimitEntry>();

// Configuration
const MAX_ATTEMPTS = 3; // Maximum sign-ups per IP
const WINDOW_MS = 60 * 60 * 1000; // 1 hour window
const CLEANUP_INTERVAL_MS = 10 * 60 * 1000; // Clean up expired entries every 10 minutes

// Periodic cleanup of expired entries to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  const keys = Array.from(store.keys());
  for (const key of keys) {
    const entry = store.get(key);
    if (entry && now - entry.firstAttempt > WINDOW_MS) {
      store.delete(key);
    }
  }
}, CLEANUP_INTERVAL_MS);

/**
 * Extract the client IP address from the request.
 * Handles proxied requests (Cloudflare, nginx, etc.)
 */
export function getClientIp(req: { headers: Record<string, string | string[] | undefined>; ip?: string; connection?: { remoteAddress?: string } }): string {
  // Cloudflare
  const cfIp = req.headers["cf-connecting-ip"];
  if (cfIp && typeof cfIp === "string") return cfIp;

  // Standard proxy header
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) {
    const ip = typeof forwarded === "string" ? forwarded.split(",")[0].trim() : forwarded[0];
    if (ip) return ip;
  }

  // Express req.ip or raw connection
  return req.ip || req.connection?.remoteAddress || "unknown";
}

/**
 * Check if an IP has exceeded the rate limit.
 * Returns { allowed: true } if within limits, or { allowed: false, retryAfterMs } if blocked.
 */
export function checkRateLimit(ip: string): { allowed: boolean; retryAfterMs?: number } {
  const now = Date.now();
  const entry = store.get(ip);

  if (!entry) {
    // First attempt from this IP
    store.set(ip, { count: 1, firstAttempt: now });
    return { allowed: true };
  }

  // Check if the window has expired
  if (now - entry.firstAttempt > WINDOW_MS) {
    // Reset the window
    store.set(ip, { count: 1, firstAttempt: now });
    return { allowed: true };
  }

  // Within the window — check count
  if (entry.count >= MAX_ATTEMPTS) {
    const retryAfterMs = WINDOW_MS - (now - entry.firstAttempt);
    return { allowed: false, retryAfterMs };
  }

  // Increment and allow
  entry.count++;
  return { allowed: true };
}

/**
 * Minimum time (in milliseconds) that a form submission should take.
 * Forms submitted faster than this are likely bots.
 */
export const MIN_SUBMISSION_TIME_MS = 3000; // 3 seconds

/**
 * Validate submission timing.
 * The client sends a timestamp of when the form was first rendered.
 * If the submission arrives too quickly, it's likely automated.
 */
export function checkSubmissionTiming(formLoadedAt: number): boolean {
  const elapsed = Date.now() - formLoadedAt;
  return elapsed >= MIN_SUBMISSION_TIME_MS;
}

// Export for testing
export function _resetStore() {
  store.clear();
}

export { MAX_ATTEMPTS, WINDOW_MS };
