export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const [users, sites, access] = await Promise.all([
    prisma.user.count(),
    prisma.site.count(),
    prisma.userSiteRole.count(),
  ])

  return { users, sites, access }
})