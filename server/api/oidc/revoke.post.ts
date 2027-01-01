export default defineEventHandler(async (event) => {
  const authHeader = getHeader(event, 'authorization') || ''
  let clientId = ''
  let clientSecret = ''

  if (authHeader.startsWith('Basic ')) {
    const decoded = Buffer.from(authHeader.slice(6), 'base64').toString()
    const [id, secret] = decoded.split(':')
    clientId = id || ''
    clientSecret = secret || ''
  }

  const raw = (await readRawBody(event)) || ''
  const contentType = getHeader(event, 'content-type') || ''
  let body: Record<string, string>
  if (contentType.includes('application/json')) {
    body = JSON.parse(raw)
  } else {
    body = Object.fromEntries(new URLSearchParams(raw))
  }

  clientId = clientId || body.client_id || ''
  clientSecret = clientSecret || body.client_secret || ''

  // ─── Проверка клиента — timing-safe ─────────────────────────
  const site = await prisma.site.findUnique({ where: { clientId } })
  if (
    !site ||
    !site.isActive ||
    !constantTimeEqual(site.clientSecret, clientSecret)
  ) {
    throw createError({ statusCode: 401, message: 'invalid_client' })
  }

  const token = body.token
  if (!token) throw createError({ statusCode: 400, message: 'invalid_request' })

  const tokenHash = hashToken(token)

  // Пробуем как refresh-token
  const refresh = await prisma.refreshToken.findUnique({ where: { tokenHash } })
  if (refresh && refresh.siteId === site.id) {
    await prisma.refreshToken.update({
      where: { id: refresh.id },
      data: { revokedAt: new Date() },
    })
    await auditLog(event, 'token.revoked', refresh.userId, { siteId: site.id })
  }

  // JWT access-token отозвать нельзя (stateless), но это и не обязательно
  // — время жизни 1 час. RFC 7009 говорит всегда возвращать 200.
  setHeader(event, 'Cache-Control', 'no-store')
  return { ok: true }
})