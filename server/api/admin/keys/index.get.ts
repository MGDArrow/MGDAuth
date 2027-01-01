export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const keys = await prisma.signingKey.findMany({
    orderBy: { createdAt: 'desc' },
  })

  return keys.map((k) => ({
    id: k.id,
    kid: k.kid,
    algorithm: k.algorithm,
    active: k.active,
    current: k.current,
    createdAt: k.createdAt,
  }))
})