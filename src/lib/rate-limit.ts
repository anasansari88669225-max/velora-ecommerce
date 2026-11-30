/**
 * Lightweight in-memory sliding-window rate limiter.
 * Suitable for a single-node deployment (no Redis required).
 */
const buckets = new Map<string, number[]>()

export function rateLimit(
  key: string,
  max: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now()
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs)

  if (hits.length >= max) {
    buckets.set(key, hits)
    const retryAfterMs = windowMs - (now - hits[0])
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) }
  }

  hits.push(now)
  buckets.set(key, hits)

  // opportunistic cleanup so the map cannot grow unbounded
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (!v.some((t) => now - t < windowMs)) buckets.delete(k)
    }
  }
  return { allowed: true, retryAfterSeconds: 0 }
}
