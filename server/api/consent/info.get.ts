export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const id = String(query.id || '')

  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const pending = await prisma.pendingAuthorization.findUnique({
    where: { id },
    include: { site: true, user: true },
  })

  if (!pending) throw createError({ statusCode: 404, message: 'Not found' })
  if (pending.userId !== session.user.id) throw createError({ statusCode: 403, message: 'Forbidden' })
  if (pending.expiresAt < new Date()) {
    throw createError({ statusCode: 400, message: 'Authorization expired' })
  }

  const scopes = pending.scope.split(' ').filter(Boolean)

  const scopeDescriptions: Record<string, string> = {
    openid: 'Подтвердить вашу личность',
    profile: 'Получить ваше имя',
    email: 'Получить ваш email',
    roles: 'Получить ваши роли на этом сайте',
    offline_access: 'Оставаться в системе, пока вы не выйдете',
  }

  return {
    id: pending.id,
    site: {
      name: pending.site.name,
      slug: pending.site.slug,
      domain: pending.site.domain,
    },
    scopes: scopes.map((s) => ({
      code: s,
      description: scopeDescriptions[s] || s,
    })),
  }
})