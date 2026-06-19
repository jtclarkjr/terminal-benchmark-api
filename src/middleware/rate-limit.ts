import type { Context, Next } from 'hono'

const WINDOW_MS = 60_000 // 1 minute
const MAX_REQUESTS = 60 // per window per IP

const hits = new Map<string, { count: number; resetAt: number }>()

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now()
  for (const [key, val] of hits) {
    if (now > val.resetAt) hits.delete(key)
  }
}, 5 * 60_000)

function getClientIp(c: Context): string {
  return (
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || c.req.header('x-real-ip') || 'unknown'
  )
}

export async function rateLimiter(c: Context, next: Next) {
  const ip = getClientIp(c)
  const now = Date.now()
  const entry = hits.get(ip)

  if (!entry || now > entry.resetAt) {
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    c.header('X-RateLimit-Limit', String(MAX_REQUESTS))
    c.header('X-RateLimit-Remaining', String(MAX_REQUESTS - 1))
    return next()
  }

  entry.count++

  if (entry.count > MAX_REQUESTS) {
    c.header('X-RateLimit-Limit', String(MAX_REQUESTS))
    c.header('X-RateLimit-Remaining', '0')
    c.header('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)))
    return c.json({ error: 'Too many requests' }, 429)
  }

  c.header('X-RateLimit-Limit', String(MAX_REQUESTS))
  c.header('X-RateLimit-Remaining', String(MAX_REQUESTS - entry.count))
  return next()
}
