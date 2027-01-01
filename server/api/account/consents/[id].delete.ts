export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const consent = await prisma.consent.findUnique({ where: { id } })
  if (!consent || consent.userId !== session.user.id) {
    throw createError({ statusCode: 404, message: 'Not found' })
  }

  await prisma.consent.delete({ where: { id } })
  await auditLog(event, 'consent.revoked.by.user', session.user.id, { siteId: consent.siteId })
  return { ok: true }
})