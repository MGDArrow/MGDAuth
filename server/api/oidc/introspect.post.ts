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

  // ─── JWT access-token ─────────────────────────────────────
  try {
    const payload = await verifyJwt(token, { audience: site.clientId })
    const user = await prisma.user.findUnique({ where: { id: payload.sub as string } })
    if (!user || !user.isActive) return { active: false }

    return {
      active: true,
      scope: payload.scope,
      client_id: clientId,
      username: user.email,
      token_type: 'Bearer',
      exp: payload.exp,
      iat: payload.iat,
      sub: payload.sub,
      aud: payload.aud,
      iss: payload.iss,
      ...(payload.roles ? { roles: payload.roles } : {}),
    }
  } catch {}

  // ─── Refresh-token ────────────────────────────────────────
  const tokenHash = hashToken(token)
  const refresh = await prisma.refreshToken.findUnique({ where: { tokenHash } })
  if (
    refresh &&
    refresh.siteId === site.id &&
    !refresh.revokedAt &&
    !refresh.usedAt &&
    refresh.expiresAt > new Date()
  ) {
    return {
      active: true,
      scope: refresh.scope,
      client_id: clientId,
      token_type: 'refresh_token',
      exp: Math.floor(refresh.expiresAt.getTime() / 1000),
      iat: Math.floor(refresh.createdAt.getTime() / 1000),
      sub: refresh.userId,
      aud: site.clientId,
    }
  }

  return { active: false }
})