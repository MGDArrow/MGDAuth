export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const keys = await prisma.passkeyCredential.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
  })

  return keys.map((k) => ({
    id: k.id,
    credentialId: k.credentialId,
    name: k.name,
    transports: k.transports,
    createdAt: k.createdAt,
    lastUsedAt: k.lastUsedAt,
  }))
})