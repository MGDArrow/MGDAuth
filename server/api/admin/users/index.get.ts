export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      name: true,
      isMainAdmin: true,
      isActive: true,
      createdAt: true,
      roles: {
        select: {
          id: true,
          siteId: true,
          role: true,
          site: { select: { slug: true, name: true } },
        },
      },
      totpCredential: { select: { verified: true } },
      _count: { select: { passkeys: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return users.map((u) => ({
    ...u,
    mfa: {
      totp: !!u.totpCredential?.verified,
      passkeys: u._count.passkeys,
    },
    totpCredential: undefined,
    _count: undefined,
  }))
})