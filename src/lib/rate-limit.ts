import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

// Create a Redis client for rate limiting
// In development, we can use a local Redis or skip rate limiting if no Redis is configured
const redisUrl = process.env.UPSTASH_REDIS_REST_URL
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN

let redis: Redis | null = null
if (redisUrl && redisToken) {
  redis = new Redis({
    url: redisUrl,
    token: redisToken,
  })
}

// In-memory fallback for development (not suitable for production multi-instance)
class InMemoryRateLimiter {
  private store = new Map<string, { count: number; resetAt: number }>()
  private maxLimit: number
  private windowMs: number

  constructor(limit: number, windowMs: number) {
    this.maxLimit = limit
    this.windowMs = windowMs
  }

  async limit(identifier: string) {
    const now = Date.now()
    const key = identifier
    const existing = this.store.get(key)

    if (!existing || now > existing.resetAt) {
      this.store.set(key, { count: 1, resetAt: now + this.windowMs })
      return { success: true, limit: this.maxLimit, remaining: this.maxLimit - 1, reset: now + this.windowMs }
    }

    if (existing.count >= this.maxLimit) {
      return { success: false, limit: this.maxLimit, remaining: 0, reset: existing.resetAt }
    }

    existing.count++
    return { success: true, limit: this.maxLimit, remaining: this.maxLimit - existing.count, reset: existing.resetAt }
  }
}

// Rate limiter configurations for different endpoints
export const rateLimiters = {
  signup: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(5, '1 h'),
        analytics: true,
        prefix: 'ratelimit:auth:signup',
      })
    : new InMemoryRateLimiter(5, 60 * 60 * 1000),
  signin: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(10, '15 m'),
        analytics: true,
        prefix: 'ratelimit:auth:signin',
      })
    : new InMemoryRateLimiter(10, 15 * 60 * 1000),
  oauth: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(20, '1 h'),
        analytics: true,
        prefix: 'ratelimit:auth:oauth',
      })
    : new InMemoryRateLimiter(20, 60 * 60 * 1000),
  resetPasswordRequest: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(3, '1 h'),
        analytics: true,
        prefix: 'ratelimit:auth:reset-request',
      })
    : new InMemoryRateLimiter(3, 60 * 60 * 1000),
  resetPasswordUpdate: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(5, '1 h'),
        analytics: true,
        prefix: 'ratelimit:auth:reset-update',
      })
    : new InMemoryRateLimiter(5, 60 * 60 * 1000),
  // P0 FINDING-001: Rate limiting for internship application endpoints
  applyInternship: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(5, '1 m'), // 5 req/min per user
        analytics: true,
        prefix: 'ratelimit:internship:apply',
      })
    : new InMemoryRateLimiter(5, 60 * 1000),
  bulkStatusUpdate: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 req/min per admin
        analytics: true,
        prefix: 'ratelimit:admin:bulk-status',
      })
    : new InMemoryRateLimiter(10, 60 * 1000),
  withdrawApplication: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 req/min per user
        analytics: true,
        prefix: 'ratelimit:application:withdraw',
      })
    : new InMemoryRateLimiter(10, 60 * 1000),
  updateApplicationStatus: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 req/min per admin
        analytics: true,
        prefix: 'ratelimit:admin:update-status',
      })
    : new InMemoryRateLimiter(10, 60 * 1000),
  // Admin dashboard rate limiters
  adminDashboard: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(30, '1 m'), // 30 req/min per admin
        analytics: true,
        prefix: 'ratelimit:admin:dashboard',
      })
    : new InMemoryRateLimiter(30, 60 * 1000),
  adminUsers: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(20, '1 m'), // 20 req/min per admin
        analytics: true,
        prefix: 'ratelimit:admin:users',
      })
    : new InMemoryRateLimiter(20, 60 * 1000),
  adminContent: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(20, '1 m'), // 20 req/min per admin
        analytics: true,
        prefix: 'ratelimit:admin:content',
      })
    : new InMemoryRateLimiter(20, 60 * 1000),
  // Avatar upload rate limiters
  avatarUpload: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 req/min per user
        analytics: true,
        prefix: 'ratelimit:avatar:upload',
      })
    : new InMemoryRateLimiter(10, 60 * 1000),
  avatarDelete: redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(5, '1 m'), // 5 req/min per user
        analytics: true,
        prefix: 'ratelimit:avatar:delete',
      })
    : new InMemoryRateLimiter(5, 60 * 1000),
} as const

export type RateLimitKey = keyof typeof rateLimiters

// Helper to get client IP from request headers
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  const realIp = request.headers.get('x-real-ip')
  if (realIp) {
    return realIp
  }
  return 'unknown'
}

// Helper to check rate limit and return standardized response
export async function checkRateLimit(
  key: RateLimitKey,
  identifier: string
): Promise<{ success: boolean; limit: number; remaining: number; reset: number } | null> {
  const limiter = rateLimiters[key]
  if (!limiter) {
    // Rate limiting disabled (no Redis configured and no fallback)
    return null
  }

  const result = await limiter.limit(identifier)
  return {
    success: result.success,
    limit: result.limit,
    remaining: result.remaining,
    reset: result.reset,
  }
}

// Create a rate-limited response with proper headers
export function createRateLimitResponse(result: { limit: number; remaining: number; reset: number }): Response {
  const resetSeconds = Math.ceil((result.reset - Date.now()) / 1000)
  return new Response(JSON.stringify({ error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } }), {
    status: 429,
    headers: {
      'Content-Type': 'application/json',
      'Retry-After': String(Math.max(1, resetSeconds)),
      'X-RateLimit-Limit': String(result.limit),
      'X-RateLimit-Remaining': String(result.remaining),
      'X-RateLimit-Reset': String(Math.ceil(result.reset / 1000)),
    },
  })
}

// Error class for rate limiting
export class RateLimitExceededError extends Error {
  public readonly limit: number
  public readonly remaining: number
  public readonly reset: number

  constructor(limit: number, remaining: number, reset: number) {
    super('Too many requests. Please try again later.')
    this.name = 'RateLimitExceededError'
    this.limit = limit
    this.remaining = remaining
    this.reset = reset
  }
}