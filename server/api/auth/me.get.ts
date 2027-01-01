export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const roles = await prisma.userSiteRole.findMany({
    where: { userId: session.user.id },
    include: { site: { select: { slug: true, name: true } } },
  })

  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
    phone: session.user.phone,
    isMainAdmin: session.user.isMainAdmin,
    mustChangePassword: session.user.mustChangePassword,
    roles: roles.map((r) => ({
      siteId: r.siteId,
      siteSlug: r.site.slug,
      siteName: r.site.name,
      role: r.role,
    })),
  }
})