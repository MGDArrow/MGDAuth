export default defineEventHandler(async (event) => {
  const pending = await getMfaPendingSession(event)
  if (!pending) return { pending: false }

  const [totp, passkeysCount] = await Promise.all([
    prisma.totpCredential.findUnique({ where: { userId: pending.userId } }),
    prisma.passkeyCredential.count({ where: { userId: pending.userId } }),
  ])

  return {
    pending: true,
    userId: pending.userId,
    methods: {
      totp: !!totp?.verified,
      passkey: passkeysCount > 0,
    },
    user: {
      email: pending.user.email,
      name: pending.user.name,
    },
  }
})