export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const query = getQuery(event)
  const limit = Math.min(Math.max(Number(query.limit) || 30, 1), 100)

  return prisma.auditLog.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: { id: true, action: true, ip: true, userAgent: true, createdAt: true },
  })
})