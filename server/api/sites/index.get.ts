export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const sites = await prisma.site.findMany({
    where: { isActive: true },
    select: { id: true, name: true, slug: true, domain: true },
    orderBy: { name: 'asc' },
  })

  const userRoles = await prisma.userSiteRole.findMany({
    where: { userId: session.user.id },
    select: { siteId: true, role: true },
  })
  const roleMap = new Map(userRoles.map((r) => [r.siteId, r.role]))

  return sites.map((s) => ({
    ...s,
    role: roleMap.get(s.id) || null,
  }))
})