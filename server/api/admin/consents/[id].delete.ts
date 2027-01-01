export default defineEventHandler(async (event) => {
  const session = await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const consent = await prisma.consent.findUnique({ where: { id } })
  if (!consent) throw createError({ statusCode: 404, message: 'Not found' })

  await prisma.consent.delete({ where: { id } })
  await auditLog(event, 'consent.revoked', consent.userId, {
    siteId: consent.siteId,
    revokedBy: session.user.id,
  })

  return { ok: true }
})