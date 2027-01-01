import { verifyAuthenticationResponse } from '@simplewebauthn/server'

export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  await rateLimitOrThrow(event, `webauthn:ip:${ip}`, 15, 60_000,
    'Слишком много попыток. Попробуйте позже.')

  const body = await readBody(event)
  const response = body?.response

  const credentialId = response?.id
  if (!credentialId) throw createError({ statusCode: 400, message: 'Missing credential id' })

  await rateLimitOrThrow(event, `webauthn:cred:${credentialId}`, 10, 5 * 60_000,
    'Слишком много попыток для этого ключа.')

  const expectedChallenge = getChallengeCookie(event, 'auth_')
  clearChallengeCookie(event, 'auth_')
  if (!expectedChallenge) throw createError({ statusCode: 400, message: 'Challenge expired' })

  const cred = await prisma.passkeyCredential.findUnique({
    where: { credentialId },
    include: { user: true },
  })

  if (!cred || !cred.user.isActive) {
    await auditLog(event, 'login.passkey.failed', null, { credentialId })
    throw createError({ statusCode: 401, message: 'Unknown credential' })
  }

  const { rpID, origin } = getWebAuthnConfig()

  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: cred.credentialId,
      publicKey: new Uint8Array(cred.publicKey),
      counter: Number(cred.counter),
    },
  })

  if (!verification.verified) {
    await auditLog(event, 'login.passkey.failed', cred.userId, { credentialId })
    throw createError({ statusCode: 401, message: 'Verification failed' })
  }

  await prisma.passkeyCredential.update({
    where: { id: cred.id },
    data: {
      counter: BigInt(verification.authenticationInfo.newCounter),
      lastUsedAt: new Date(),
    },
  })

  const pending = await getMfaPendingSession(event)
  if (pending) await destroyMfaPendingSession(event)

  await createSession(event, cred.userId)
  await auditLog(event, 'login.passkey.success', cred.userId)

  return { ok: true }
})