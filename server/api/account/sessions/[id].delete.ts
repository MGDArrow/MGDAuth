export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const target = await prisma.session.findUnique({ where: { id } })
  if (!target || target.userId !== session.user.id) {
    throw createError({ statusCode: 404, message: 'Not found' })
  }

  await prisma.session.delete({ where: { id } })
  await auditLog(event, 'session.revoked', session.user.id, { sessionId: id })
  return { ok: true }
})