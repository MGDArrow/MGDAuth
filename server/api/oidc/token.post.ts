import { createHash } from 'node:crypto'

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
    try {
      body = JSON.parse(raw)
    } catch {
      throw createError({ statusCode: 400, message: 'invalid_request' })
    }
  } else {
    body = Object.fromEntries(new URLSearchParams(raw))
  }

  clientId = clientId || body.client_id || ''
  clientSecret = clientSecret || body.client_secret || ''

  const grantType = body.grant_type

  // ─── Проверка клиента — timing-safe ─────────────────────────
  const site = await prisma.site.findUnique({ where: { clientId } })
  if (
    !site ||
    !site.isActive ||
    !constantTimeEqual(site.clientSecret, clientSecret)
  ) {
    throw createError({ statusCode: 401, message: 'invalid_client' })
  }

  if (grantType === 'authorization_code') {
    return await handleAuthorizationCode(event, body, site)
  }

  if (grantType === 'refresh_token') {
    return await handleRefreshToken(event, body, site)
  }

  throw createError({ statusCode: 400, message: 'unsupported_grant_type' })
})

async function handleAuthorizationCode(
  event: any,
  body: Record<string, string>,
  site: any,
) {
  const { code, redirect_uri, code_verifier } = body

  const authCode = await prisma.authorizationCode.findUnique({
    where: { code },
    include: { user: true },
  })

  if (!authCode) throw createError({ statusCode: 400, message: 'invalid_grant' })
  if (authCode.usedAt) throw createError({ statusCode: 400, message: 'invalid_grant' })
  if (authCode.expiresAt < new Date()) throw createError({ statusCode: 400, message: 'invalid_grant' })
  if (authCode.siteId !== site.id) throw createError({ statusCode: 400, message: 'invalid_grant' })
  if (authCode.redirectUri !== redirect_uri) throw createError({ statusCode: 400, message: 'invalid_grant' })

  // ─── PKCE обязателен ───────────────────────────────────────
  if (!authCode.codeChallenge) {
    throw createError({ statusCode: 400, message: 'invalid_grant' })
  }
  if (!code_verifier) {
    throw createError({ statusCode: 400, message: 'invalid_grant' })
  }
  const challenge = createHash('sha256').update(code_verifier).digest('base64url')
  if (challenge !== authCode.codeChallenge) {
    throw createError({ statusCode: 400, message: 'invalid_grant' })
  }

  // 🔒 Атомарно: только один запрос проставит usedAt
  const result = await prisma.authorizationCode.updateMany({
    where: { id: authCode.id, usedAt: null },
    data: { usedAt: new Date() },
  })
  if (result.count !== 1) {
    throw createError({ statusCode: 400, message: 'invalid_grant' })
  }

  return await issueTokens(event, {
    user: authCode.user,
    site,
    scope: authCode.scope,
    nonce: authCode.nonce,
  })
}

async function handleRefreshToken(
  event: any,
  body: Record<string, string>,
  site: any,
) {
  const refreshToken = body.refresh_token
  if (!refreshToken) throw createError({ statusCode: 400, message: 'invalid_request' })

  let record
  try {
    record = await consumeRefreshToken(refreshToken, site.id)
  } catch (e: any) {
    await auditLog(event, 'token.refresh_failed', null, { siteId: site.id, reason: e.message })
    throw createError({ statusCode: 400, message: 'invalid_grant' })
  }

  const user = await prisma.user.findUnique({ where: { id: record.userId } })
  if (!user || !user.isActive) {
    throw createError({ statusCode: 400, message: 'invalid_grant' })
  }

  return await issueTokens(event, {
    user,
    site,
    scope: record.scope,
    nonce: null,
    rotateFrom: record.id,
  })
}

async function issueTokens(
  event: any,
  params: { user: any; site: any; scope: string; nonce: string | null; rotateFrom?: string },
) {
  const { user, site, scope, nonce, rotateFrom } = params

  const roleRecords = await prisma.userSiteRole.findMany({
    where: { userId: user.id, siteId: site.id },
  })
  const roles = roleRecords.map((r) => r.role)
  const scopes = scope.split(' ').filter(Boolean)

  const expiresIn = 3600

  const accessToken = await signJwt(
    { scope, site_id: site.id, roles },
    { expiresIn: `${expiresIn}s`, audience: site.clientId, subject: user.id },
  )

  // ─── ID token: только claims, разрешённые scope ────────────
  const idPayload: Record<string, any> = {}
  if (nonce) idPayload.nonce = nonce
  if (scopes.includes('email')) {
    idPayload.email = user.email
    idPayload.email_verified = user.emailVerified
  }
  if (scopes.includes('profile')) {
    idPayload.name = user.name
  }
  if (scopes.includes('roles')) {
    idPayload.roles = roles
  }

  const idToken = await signJwt(idPayload, {
    expiresIn: `${expiresIn}s`,
    audience: site.clientId,
    subject: user.id,
  })

  const refreshToken = await createRefreshToken(user.id, site.id, scope)

  if (rotateFrom) {
    await prisma.refreshToken
      .update({ where: { id: rotateFrom }, data: { replacedBy: refreshToken } })
      .catch(() => {})
  }

  await auditLog(event, rotateFrom ? 'token.refreshed' : 'token.issued', user.id, {
    siteId: site.id,
    scope,
  })

  setHeader(event, 'Cache-Control', 'no-store')
  setHeader(event, 'Pragma', 'no-cache')

  return {
    access_token: accessToken,
    id_token: idToken,
    refresh_token: refreshToken,
    token_type: 'Bearer',
    expires_in: expiresIn,
    scope,
  }
}