export default defineEventHandler((event) => {
  // ─── Базовая защита ─────────────────────────────────────────
  setHeader(event, 'X-Frame-Options', 'DENY')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  setHeader(event, 'Referrer-Policy', 'strict-origin-when-cross-origin')
  setHeader(event, 'X-XSS-Protection', '0')
  setHeader(event, 'Permissions-Policy', 'camera=(), microphone=(), geolocation=(), interest-cohort=()')

  // ─── CSP ────────────────────────────────────────────────────
  // Nuxt нуждается в 'unsafe-inline' для script (hydration) и style (scoped).
  // Для более строгой политики — использовать nuxt-security с nonce.
  setHeader(
    event,
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "style-src 'self' 'unsafe-inline'",
      "script-src 'self' 'unsafe-inline'",
      "connect-src 'self'",
      "object-src 'none'",
      "worker-src 'self' blob:",
    ].join('; '),
  )

  // ─── HSTS (только в проде) ──────────────────────────────────
  if (process.env.NODE_ENV === 'production') {
    setHeader(event, 'Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  }
})