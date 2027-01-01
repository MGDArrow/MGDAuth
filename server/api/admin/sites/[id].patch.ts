export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const body = await readBody(event)
  const data: Record<string, any> = {}

  if (typeof body.name === 'string') data.name = body.name
  if (typeof body.domain === 'string') data.domain = body.domain || null
  if (typeof body.isActive === 'boolean') data.isActive = body.isActive
  if (Array.isArray(body.redirectUris)) data.redirectUris = body.redirectUris

  if (Object.keys(data).length === 0) {
    throw createError({ statusCode: 400, message: 'Нет данных для обновления' })
  }

  const site = await prisma.site.update({
    where: { id },
    data,
    select: {
      id: true,
      name: true,
      slug: true,
      domain: true,
      redirectUris: true,
      clientId: true,
      isActive: true,
    },
  })

  await auditLog(event, 'admin.site.updated', null, {
    siteId: site.id,
    slug: site.slug,
    changes: Object.keys(data),
  })

  return site
})