export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      emailVerified: true,
      isMainAdmin: true,
      createdAt: true,
      passwordHash: true,
      totpCredential: { select: { verified: true } },
    },
  })

  if (!user) throw createError({ statusCode: 404, message: 'Not found' })

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    emailVerified: user.emailVerified,
    isMainAdmin: user.isMainAdmin,
    createdAt: user.createdAt,
    hasPassword: !!user.passwordHash,
    hasTotp: !!user.totpCredential?.verified,
  }
})