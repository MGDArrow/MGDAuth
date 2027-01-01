/**
 * In-memory rate limiter.
 *
 * ⚠️ Работает в пределах одного процесса. Для multi-instance развёртывания
 * заменить реализацию на Redis (см. `checkRateLimit` / `resetRateLimit`),
 * сохраняя async-интерфейс — вызывающий код менять не придётся.
 */

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

let cleanupTimer: NodeJS.Timeout | null = null
function ensureCleanup() {
  if (cleanupTimer) return
  cleanupTimer = setInterval(() => {
    const now = Date.now()
    for (const [k, v] of buckets) {
      if (v.resetAt <= now) buckets.delete(k)
    }
  }, 60_000)
  cleanupTimer.unref?.()
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: number
  retryAfterSec: number
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  ensureCleanup()
  const now = Date.now()
  const bucket = buckets.get(key)

  if (!bucket || bucket.resetAt <= now) {
    const resetAt = now + windowMs
    buckets.set(key, { count: 1, resetAt })
    return {
      allowed: true,
      remaining: limit - 1,
      resetAt,
      retryAfterSec: Math.ceil(windowMs / 1000),
    }
  }

  if (bucket.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: bucket.resetAt,
      retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000),
    }
  }

  bucket.count++
  return {
    allowed: true,
    remaining: limit - bucket.count,
    resetAt: bucket.resetAt,
    retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000),
  }
}

export async function resetRateLimit(key: string): Promise<void> {
  buckets.delete(key)
}

export async function rateLimitOrThrow(
  event: any,
  key: string,
  limit: number,
  windowMs: number,
  message = 'Слишком много попыток. Попробуйте позже.',
): Promise<RateLimitResult> {
  const result = await checkRateLimit(key, limit, windowMs)
  if (!result.allowed) {
    setHeader(event, 'Retry-After', String(result.retryAfterSec))
    throw createError({ statusCode: 429, message })
  }
  return result
}