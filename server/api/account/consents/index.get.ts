export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  return prisma.consent.findMany({
    where: { userId: session.user.id },
    include: { site: { select: { id: true, slug: true, name: true, domain: true } } },
    orderBy: { createdAt: 'desc' },
  })
})