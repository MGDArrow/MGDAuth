export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  return prisma.userSiteRole.findMany({
    include: {
      user: { select: { id: true, email: true, name: true } },
      site: { select: { id: true, slug: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
})