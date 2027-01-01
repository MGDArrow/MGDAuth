export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const existing = await prisma.site.findUnique({
    where: { id },
    select: { id: true, slug: true, name: true },
  })
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Not found' })
  }

  await prisma.site.delete({ where: { id } })

  await auditLog(event, 'admin.site.deleted', null, {
    siteId: existing.id,
    slug: existing.slug,
    name: existing.name,
  })

  return { ok: true }
})