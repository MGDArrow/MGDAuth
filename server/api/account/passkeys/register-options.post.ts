import { generateRegistrationOptions } from '@simplewebauthn/server'

export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const { rpName, rpID } = getWebAuthnConfig()

  const existing = await prisma.passkeyCredential.findMany({
    where: { userId: session.user.id },
  })

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID: new TextEncoder().encode(session.user.id),
    userName: session.user.email || session.user.name || session.user.id,
    userDisplayName: session.user.name || session.user.email || '',
    attestationType: 'none',
    excludeCredentials: existing.map((k) => ({
      id: k.credentialId,
      transports: k.transports as any,
    })),
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  })

  setChallengeCookie(event, options.challenge, 'reg_')

  return options
})