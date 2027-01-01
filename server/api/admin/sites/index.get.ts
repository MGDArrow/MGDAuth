export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  return prisma.site.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      domain: true,
      redirectUris: true,
      clientId: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'desc' },
  })
})