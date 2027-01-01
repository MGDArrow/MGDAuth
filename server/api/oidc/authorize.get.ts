import { randomBytes } from 'node:crypto'

const ALLOWED_SCOPES = ['openid', 'profile', 'email', 'roles', 'offline_access']

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const {
    response_type,
    client_id,
    redirect_uri,
    scope,
    state,
    nonce,
    code_challenge,
    code_challenge_method,
  } = query as Record<string, string>

  const site = await prisma.site.findUnique({ where: { clientId: client_id } })
  if (!site || !site.isActive) {
    throw createError({ statusCode: 400, message: 'invalid_client' })
  }

  if (!redirect_uri || !site.redirectUris.includes(redirect_uri)) {
    throw createError({ statusCode: 400, message: 'invalid_redirect_uri' })
  }

  const redirect = (params: Record<string, string>) => {
    const url = new URL(redirect_uri)
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, v)
    }
    return sendRedirect(event, url.toString())
  }

  if (response_type !== 'code') {
    return redirect({ error: 'unsupported_response_type', state: state || '' })
  }

  // ─── PKCE обязателен (OAuth 2.1) ───────────────────────────
  if (!code_challenge) {
    return redirect({
      error: 'invalid_request',
      error_description: 'code_challenge is required (PKCE)',
      state: state || '',
    })
  }
  if (code_challenge_method !== 'S256') {
    return redirect({
      error: 'invalid_request',
      error_description: 'code_challenge_method must be S256',
      state: state || '',
    })
  }

  const requestedScopes = (scope || 'openid').split(' ').filter(Boolean)
  const invalidScopes = requestedScopes.filter((s) => !ALLOWED_SCOPES.includes(s))
  if (invalidScopes.length) {
    return redirect({ error: 'invalid_scope', state: state || '' })
  }

  const session = await getSession(event)
  if (!session) {
    const url = getRequestURL(event)
    const returnTo = url.pathname + url.search
    return sendRedirect(event, `/login?return_to=${encodeURIComponent(returnTo)}`)
  }

  // ─── Проверяем consent ─────────────────────────────────────
  const existingConsent = await prisma.consent.findUnique({
    where: { userId_siteId: { userId: session.user.id, siteId: site.id } },
  })

  const consentCoversRequested = existingConsent
    ? requestedScopes.every((s) => existingConsent.scopes.includes(s))
    : false

  if (!consentCoversRequested) {
    const pending = await prisma.pendingAuthorization.create({
      data: {
        userId: session.user.id,
        siteId: site.id,
        responseType: response_type,
        redirectUri: redirect_uri,
        scope: requestedScopes.join(' '),
        state: state || null,
        nonce: nonce || null,
        codeChallenge: code_challenge,
        codeChallengeMethod: code_challenge_method,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    })

    return sendRedirect(event, `/consent?id=${pending.id}`)
  }

  // ─── Consent уже есть → генерируем код ─────────────────────
  const code = randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000)

  await prisma.authorizationCode.create({
    data: {
      code,
      userId: session.user.id,
      siteId: site.id,
      redirectUri: redirect_uri,
      scope: requestedScopes.join(' '),
      nonce: nonce || null,
      codeChallenge: code_challenge,
      codeChallengeMethod: code_challenge_method,
      expiresAt,
    },
  })

  return redirect({ code, state: state || '' })
})