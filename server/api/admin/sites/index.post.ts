export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const body = await readBody(event)
  const { name, slug, domain, redirectUris } = body || {}

  if (!name || !slug) {
    throw createError({ statusCode: 400, message: 'name и slug обязательны' })
  }

  const existing = await prisma.site.findUnique({ where: { slug } })
  if (existing) {
    throw createError({ statusCode: 400, message: 'Сайт с таким slug уже существует' })
  }

  const clientId = `site_${randomToken(8)}`
  const clientSecret = randomToken(32)

  const site = await prisma.site.create({
    data: {
      name,
      slug,
      domain: domain || null,
      redirectUris: Array.isArray(redirectUris) ? redirectUris : [],
      clientId,
      clientSecret,
    },
  })

  await auditLog(event, 'admin.site.created', null, {
    siteId: site.id,
    slug: site.slug,
    name: site.name,
  })

  // clientSecret возвращаем ТОЛЬКО один раз — при создании
  return { ...site, clientSecret }
})