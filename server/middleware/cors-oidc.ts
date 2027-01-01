/**
 * CORS для OIDC-эндпоинтов. Нужен, если клиент — браузерный SPA
 * (PKCE-flow прямо из браузера, без серверного прокси).
 *
 * Безопасность обеспечивается PKCE + client_secret на token-эндпоинте,
 * поэтому Origin не валидируем — просто отражаем. Для более строгой
 * политики можно сверять Origin с redirect_uris активных сайтов.
 */
export default defineEventHandler((event) => {
  const path = event.path || ''
  if (!path.startsWith('/api/oidc/')) return

  const origin = getHeader(event, 'origin')
  if (origin) {
    setHeader(event, 'Access-Control-Allow-Origin', origin)
    setHeader(event, 'Vary', 'Origin')
    setHeader(event, 'Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    setHeader(event, 'Access-Control-Allow-Headers', 'Content-Type, Authorization')
    setHeader(event, 'Access-Control-Max-Age', '86400')
  }

  if (event.method === 'OPTIONS') {
    setHeader(event, 'Content-Length', '0')
    return ''
  }
})