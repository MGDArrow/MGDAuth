export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const key = await prisma.passkeyCredential.findUnique({ where: { id } })
  if (!key || key.userId !== session.user.id) {
    throw createError({ statusCode: 404, message: 'Not found' })
  }

  await prisma.passkeyCredential.delete({ where: { id } })
  await auditLog(event, 'mfa.passkey.removed', session.user.id, {
    credentialId: key.credentialId,
  })

  // Уведомление (fire-and-forget)
  fireSecurityNotification(event, session.user.email, 'passkey.removed', {
    name: key.name || undefined,
  })

  return { ok: true }
})