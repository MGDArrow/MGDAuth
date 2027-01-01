import { verifyRegistrationResponse } from '@simplewebauthn/server'

export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const body = await readBody(event)
  const name = typeof body?.name === 'string' ? body.name : null
  const response = body?.response

  const expectedChallenge = getChallengeCookie(event, 'reg_')
  clearChallengeCookie(event, 'reg_')

  if (!expectedChallenge) throw createError({ statusCode: 400, message: 'Challenge expired' })

  const { rpID, origin } = getWebAuthnConfig()

  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
  })

  if (!verification.verified || !verification.registrationInfo) {
    throw createError({ statusCode: 400, message: 'Verification failed' })
  }

  const { credential } = verification.registrationInfo

  await prisma.passkeyCredential.create({
    data: {
      userId: session.user.id,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey),
      counter: BigInt(credential.counter),
      transports: (response.response?.transports || []) as string[],
      name: name || 'Passkey',
    },
  })

  await auditLog(event, 'mfa.passkey.added', session.user.id, { name })

  // Уведомление (fire-and-forget)
  fireSecurityNotification(event, session.user.email, 'passkey.added', { name })

  return { ok: true }
})