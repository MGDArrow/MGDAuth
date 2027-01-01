import { randomBytes } from 'node:crypto'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const id = String(body?.id || '')

  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const pending = await prisma.pendingAuthorization.findUnique({
    where: { id },
    include: { site: true },
  })

  if (!pending) throw createError({ statusCode: 404, message: 'Not found' })
  if (pending.userId !== session.user.id) throw createError({ statusCode: 403, message: 'Forbidden' })
  if (pending.expiresAt < new Date()) {
    throw createError({ statusCode: 400, message: 'Authorization expired' })
  }

  const scopes = pending.scope.split(' ').filter(Boolean)

  // Сохраняем consent (upsert)
  const existing = await prisma.consent.findUnique({
    where: { userId_siteId: { userId: session.user.id, siteId: pending.siteId } },
  })

  if (existing) {
    await prisma.consent.update({
      where: { id: existing.id },
      data: { scopes: Array.from(new Set([...existing.scopes, ...scopes])) },
    })
  } else {
    await prisma.consent.create({
      data: {
        userId: session.user.id,
        siteId: pending.siteId,
        scopes,
      },
    })
  }

  await auditLog(event, 'consent.granted', session.user.id, {
    siteId: pending.siteId,
    scopes,
  })

  // Генерируем auth code
  const code = randomBytes(32).toString('hex')

  await prisma.authorizationCode.create({
    data: {
      code,
      userId: session.user.id,
      siteId: pending.siteId,
      redirectUri: pending.redirectUri,
      scope: pending.scope,
      nonce: pending.nonce,
      codeChallenge: pending.codeChallenge,
      codeChallengeMethod: pending.codeChallengeMethod,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    },
  })

  // Удаляем pending
  await prisma.pendingAuthorization.delete({ where: { id: pending.id } }).catch(() => {})

  const url = new URL(pending.redirectUri)
  url.searchParams.set('code', code)
  if (pending.state) url.searchParams.set('state', pending.state)

  return { ok: true, redirectTo: url.toString() }
})