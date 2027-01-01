import type { H3Event } from 'h3'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * Проверяет, что мутирующий запрос пришёл с того же origin.
 * Дополняет SameSite=Lax (защита от form-POST/XHR с чужих сайтов).
 *
 * Пропускает:
 *  - безопасные методы (GET/HEAD/OPTIONS)
 *  - /api/oidc/* (там своя клиентская аутентификация)
 *  - запросы без Origin/Referer (curl, сервер-к-серверу, SSR-фетчи внутри Nuxt)
 */
export function assertSameOrigin(event: H3Event) {
  const method = (event.method || 'GET').toUpperCase()
  if (SAFE_METHODS.has(method)) return

  const path = event.path || ''
  if (path.startsWith('/api/oidc/')) return

  const origin = getHeader(event, 'origin')
  const referer = getHeader(event, 'referer')
  const host = getHeader(event, 'host') || ''

  const source = origin || referer
  if (!source) {
    // Браузер без Origin/Referer — обычно safe (SameSite=Lax уже отсёк cross-site).
    // Curl/API-клиенты тоже подпадают. Пропускаем.
    return
  }

  let sourceHost = ''
  try {
    sourceHost = new URL(source).host
  } catch {
    throw createError({ statusCode: 403, message: 'CSRF: invalid origin' })
  }

  if (sourceHost === host) return

  // Дополнительно разрешаем настроенный публичный URL (для прокси/смены схемы)
  try {
    const config = useRuntimeConfig(event)
    const publicUrl = config.public.authServerUrl as string
    if (publicUrl && new URL(publicUrl).host === sourceHost) return
  } catch {}

  throw createError({ statusCode: 403, message: 'CSRF: origin mismatch' })
}