export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const existing = await prisma.userSiteRole.findUnique({ where: { id } })
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Not found' })
  }

  await prisma.userSiteRole.delete({ where: { id } })

  await auditLog(event, 'admin.access.revoked', existing.userId, {
    siteId: existing.siteId,
    role: existing.role,
  })

  return { ok: true }
})