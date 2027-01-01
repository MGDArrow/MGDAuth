export default defineEventHandler(async (event) => {
  const session = await requireAdmin(event)

  const [sessionsDeleted, tokensRevoked] = await Promise.all([
    prisma.session.deleteMany({
      where: { id: { not: session.id } }, // текущую сессию админа оставляем
    }),
    prisma.refreshToken.updateMany({
      where: { revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ])

  await auditLog(event, 'admin.force_logout_all', session.user.id, {
    sessionsDeleted: sessionsDeleted.count,
    tokensRevoked: tokensRevoked.count,
  })

  return {
    ok: true,
    sessionsDeleted: sessionsDeleted.count,
    tokensRevoked: tokensRevoked.count,
  }
})