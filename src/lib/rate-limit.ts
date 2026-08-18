// Minimal in-memory rate limiter (per-process). Good enough for a single
// server instance; swap for a DB-backed limiter if scaling out.
const buckets = new Map<string, number[]>()

// Allow `limit` calls per `windowMs` per key (default: 5 per 10 minutes).
export function rateLimit(key: string, limit = 5, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now()
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs)
  if (hits.length >= limit) {
    buckets.set(key, hits)
    return false
  }
  hits.push(now)
  buckets.set(key, hits)
  if (buckets.size > 10000) {
    // simple sweep to avoid unbounded growth
    for (const [k, v] of buckets) {
      if (v.every((t) => now - t >= windowMs)) buckets.delete(k)
    }
  }
  return true
}