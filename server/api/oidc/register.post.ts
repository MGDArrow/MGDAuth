import { randomBytes } from 'node:crypto'

/**
 * Dynamic Client Registration (RFC 7591).
 * Отключён по умолчанию — включается env:
 *   ENABLE_DCR=true
 *   DCR_ACCESS_TOKEN=<случайная строка для программной регистрации>
 *
 * Авторизация:
 *   - Bearer DCR_ACCESS_TOKEN (программная регистрация из CLI/CI)
 *   - ИЛИ сессия главного администратора
 */
export default defineEventHandler(async (event) => {
  if (process.env.ENABLE_DCR !== 'true') {
    throw createError({ statusCode: 404, message: 'Dynamic client registration is disabled' })
  }

  const authHeader = getHeader(event, 'authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
  const regToken = process.env.DCR_ACCESS_TOKEN

  let authorized = false
  if (regToken && bearer && constantTimeEqual(bearer, regToken)) {
    authorized = true
  } else {
    try {
      await requireMainAdmin(event)
      authorized = true
    } catch {
      // не админ
    }
  }

  if (!authorized) {
    throw createError({ statusCode: 401, message: 'invalid_token' })
  }

  const body = await readBody(event)
  const { client_name, redirect_uris } = body || {}

  if (!client_name || !Array.isArray(redirect_uris) || redirect_uris.length === 0) {
    throw createError({ statusCode: 400, message: 'invalid_client_metadata' })
  }
  if (redirect_uris.length > 10) {
    throw createError({ statusCode: 400, message: 'Too many redirect_uris (max 10)' })
  }

  for (const uri of redirect_uris) {
    try {
      const u = new URL(uri)
      if (!['http:', 'https:'].includes(u.protocol)) {
        throw new Error('invalid protocol')
      }
    } catch {
      throw createError({ statusCode: 400, message: `invalid_redirect_uri: ${uri}` })
    }
  }

  const slugBase =
    String(client_name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'client'

  const slug = `${slugBase}-${randomBytes(3).toString('hex')}`
  const clientId = `site_${randomToken(8)}`
  const clientSecret = randomToken(32)

  await prisma.site.create({
    data: {
      name: String(client_name).slice(0, 200),
      slug,
      redirectUris: redirect_uris.map(String),
      clientId,
      clientSecret,
    },
  })

  await auditLog(event, 'admin.dcr.created', null, { clientId, slug })

  setHeader(event, 'Cache-Control', 'no-store')
  return {
    client_id: clientId,
    client_secret: clientSecret,
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_secret_expires_at: 0,
    redirect_uris,
    client_name,
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
    token_endpoint_auth_method: 'client_secret_basic',
  }
})