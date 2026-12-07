import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// ============================================
// RATE LIMITING (edge-safe, in-memory per instance)
// shortcut: per-instance limiter, upgrade to Redis/KV when running >1 instance
// ============================================

interface RateLimitConfig {
  windowMs: number
  maxRequests: number
  keyPrefix: string
}

const RATE_LIMITS: Record<string, RateLimitConfig> = {
  'auth:login': { windowMs: 60_000, maxRequests: 5, keyPrefix: 'rl:login' },
  'auth:register': { windowMs: 60_000, maxRequests: 3, keyPrefix: 'rl:register' },
  'auth:forgot-password': { windowMs: 60_000, maxRequests: 3, keyPrefix: 'rl:forgot' },
  'auth:default': { windowMs: 60_000, maxRequests: 10, keyPrefix: 'rl:auth' },
  'api:default': { windowMs: 60_000, maxRequests: 100, keyPrefix: 'rl:api' },
  'api:auth': { windowMs: 60_000, maxRequests: 60, keyPrefix: 'rl:api:auth' },
}

const rateLimitStore = new Map<string, number[]>()

function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): { allowed: boolean; remaining: number; resetTime: number; retryAfter?: number } {
  const now = Date.now()
  const key = `${config.keyPrefix}:${identifier}`
  const hits = (rateLimitStore.get(key) ?? []).filter(t => t > now - config.windowMs)
  hits.push(now)
  rateLimitStore.set(key, hits)

  const resetTime = now + config.windowMs
  if (hits.length > config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetTime,
      retryAfter: Math.ceil(config.windowMs / 1000),
    }
  }
  return { allowed: true, remaining: config.maxRequests - hits.length, resetTime }
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

// ============================================
// MIDDLEWARE
// ============================================

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  // Next.js ships hydration data in inline <script> tags and does not stamp them
  // with a nonce, so scripts/styles must allow 'unsafe-inline'. All other
  // directives stay locked down.
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://api.stripe.com https://*.sentry.io",
    "frame-src https://js.stripe.com https://hooks.stripe.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')

  const response = NextResponse.next()
  response.headers.set('Content-Security-Policy', csp)
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  response.headers.set('Cross-Origin-Opener-Policy', 'same-origin')
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin')

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'

  if (pathname.startsWith('/api/auth/')) {
    const configKey = pathname.includes('/login')
      ? 'auth:login'
      : pathname.includes('/register')
        ? 'auth:register'
        : pathname.includes('/forgot-password')
          ? 'auth:forgot-password'
          : 'auth:default'
    const config = RATE_LIMITS[configKey] as RateLimitConfig
    const { allowed, remaining, resetTime, retryAfter } = checkRateLimit(ip, config)

    response.headers.set('X-RateLimit-Limit', config.maxRequests.toString())
    response.headers.set('X-RateLimit-Remaining', remaining.toString())
    response.headers.set('X-RateLimit-Reset', Math.ceil(resetTime / 1000).toString())

    if (!allowed) {
      return rateLimitedResponse(response, retryAfter)
    }
  }

  if (pathname.startsWith('/api/') && !pathname.startsWith('/api/auth/')) {
    const sessionToken = request.cookies.get('session')?.value
    const identifier = sessionToken ? `user:${await sha256Hex(sessionToken)}` : `ip:${ip}`
    const config = RATE_LIMITS[sessionToken ? 'api:auth' : 'api:default'] as RateLimitConfig
    const { allowed, remaining, resetTime, retryAfter } = checkRateLimit(identifier, config)

    response.headers.set('X-RateLimit-Limit', config.maxRequests.toString())
    response.headers.set('X-RateLimit-Remaining', remaining.toString())
    response.headers.set('X-RateLimit-Reset', Math.ceil(resetTime / 1000).toString())

    if (!allowed) {
      return rateLimitedResponse(response, retryAfter)
    }
  }

  return response
}

function rateLimitedResponse(response: NextResponse, retryAfter?: number) {
  return new NextResponse(
    JSON.stringify({ error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' } }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': retryAfter?.toString() || '60',
        ...Object.fromEntries(response.headers.entries()),
      },
    }
  )
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public/).*)'],
}
