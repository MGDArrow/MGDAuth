import { generateAuthenticationOptions } from '@simplewebauthn/server'

export default defineEventHandler(async (event) => {
  const { rpID } = getWebAuthnConfig()

  // Если есть mfa_pending — берём credentials конкретного пользователя
  // иначе — discoverable (allowCredentials пуст)
  const pending = await getMfaPendingSession(event)

  let allowCredentials: any[] = []
  if (pending) {
    const keys = await prisma.passkeyCredential.findMany({
      where: { userId: pending.userId },
    })
    allowCredentials = keys.map((k) => ({
      id: k.credentialId,
      transports: k.transports as any,
    }))
  }

  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials,
    userVerification: 'preferred',
  })

  setChallengeCookie(event, options.challenge, 'auth_')

  return options
})