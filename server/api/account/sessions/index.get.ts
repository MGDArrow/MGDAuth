export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const sessions = await prisma.session.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    select: { id: true, createdAt: true, expiresAt: true, ip: true, userAgent: true, tokenHash: true },
  })

  const currentToken = getCookie(event, SESSION_COOKIE_NAME) || ''
  const currentHash = currentToken ? hashToken(currentToken) : ''

  return sessions.map((s) => ({
    id: s.id,
    createdAt: s.createdAt,
    expiresAt: s.expiresAt,
    ip: s.ip,
    userAgent: s.userAgent,
    current: s.tokenHash === currentHash,
  }))
})