export default defineEventHandler(async (event) => {
  const pending = await getMfaPendingSession(event)
  if (!pending) {
    throw createError({ statusCode: 401, message: 'MFA-сессия не найдена или истекла' })
  }

  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  await rateLimitOrThrow(event, `mfa:ip:${ip}`, 15, 60_000,
    'Слишком много попыток. Попробуйте позже.')
  await rateLimitOrThrow(event, `mfa:user:${pending.userId}`, 10, 5 * 60_000,
    'Слишком много попыток подтверждения для аккаунта.')

  const body = await readBody(event)
  const code = String(body?.code || '').trim()

  if (!code) {
    throw createError({ statusCode: 400, message: 'Введите код' })
  }

  const totp = await prisma.totpCredential.findUnique({
    where: { userId: pending.userId },
  })

  if (!totp || !totp.verified) {
    throw createError({ statusCode: 400, message: 'TOTP не настроен' })
  }

  const label = pending.user.email || pending.user.name || pending.userId
  let valid = verifyTotpCode(totp.secret, code, label)
  let usedRecovery = false

  // Recovery-код
  if (!valid && totp.recoveryCodes.length > 0) {
    const normalizedCode = code.toUpperCase().replace(/[^A-F0-9]/g, '')
    const codeHash = hashToken(normalizedCode)
    const idx = totp.recoveryCodes.indexOf(codeHash)
    if (idx >= 0) {
      const newCodes = [...totp.recoveryCodes]
      newCodes.splice(idx, 1)
      await prisma.totpCredential.update({
        where: { userId: pending.userId },
        data: { recoveryCodes: newCodes },
      })
      valid = true
      usedRecovery = true
    }
  }

  if (!valid) {
    await auditLog(event, 'login.mfa.failed', pending.userId)
    throw createError({ statusCode: 401, message: 'Неверный код' })
  }

  await destroyMfaPendingSession(event)
  await createSession(event, pending.userId)
  await auditLog(event, 'login.mfa.success', pending.userId)

  if (usedRecovery) {
    await auditLog(event, 'mfa.totp.recovery.used', pending.userId)
  }

  return { ok: true, usedRecovery }
})