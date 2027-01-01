export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { email, password } = body || {}

  if (!email || !password) {
    throw createError({ statusCode: 400, message: 'Email и пароль обязательны' })
  }

  const normalizedEmail = String(email).toLowerCase()
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'

  // ─── Rate limiting ─────────────────────────────────────────
  await rateLimitOrThrow(event, `login:ip:${ip}`, 10, 60_000,
    'Слишком много попыток входа. Попробуйте через минуту.')
  await rateLimitOrThrow(event, `login:acc:${normalizedEmail}`, 5, 5 * 60_000,
    'Слишком много попыток входа для этого аккаунта.')

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } })

  if (!user || !user.passwordHash) {
    await auditLog(event, 'login.password.failed', user?.id, { email: normalizedEmail })
    throw createError({ statusCode: 401, message: 'Неверные учётные данные' })
  }

  // ─── Блокировка после N неудач ─────────────────────────────
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await auditLog(event, 'login.account.locked', user.id, { lockedUntil: user.lockedUntil })
    const secondsLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000)
    setHeader(event, 'Retry-After', String(secondsLeft))
    throw createError({
      statusCode: 423,
      message: `Аккаунт временно заблокирован. Попробуйте через ${Math.ceil(secondsLeft / 60)} мин.`,
    })
  }

  // ─── Проверка пароля ───────────────────────────────────────
  const valid = await verifyPassword(String(password), user.passwordHash)
  if (!valid) {
    const attempts = user.failedLoginAttempts + 1
    const updates: Record<string, any> = { failedLoginAttempts: attempts }

    if (attempts >= 5) {
      updates.lockedUntil = new Date(Date.now() + 15 * 60_000)
      updates.failedLoginAttempts = 0
    }

    await prisma.user.update({ where: { id: user.id }, data: updates })
    await auditLog(event, 'login.password.failed', user.id, { email: normalizedEmail, attempts })
    throw createError({ statusCode: 401, message: 'Неверные учётные данные' })
  }

  if (!user.isActive) {
    throw createError({ statusCode: 403, message: 'Аккаунт отключён' })
  }

  // Сброс счётчиков после успеха
  if (user.failedLoginAttempts > 0 || user.lockedUntil) {
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    })
  }
  await resetRateLimit(`login:acc:${normalizedEmail}`)

  // ─── MFA / обязательный MFA для админа ─────────────────────
  const mfaRequired = await userHasMfa(user.id)

  if (user.isMainAdmin && !mfaRequired) {
    await createSession(event, user.id)
    await auditLog(event, 'login.password.success', user.id, { mfaSetupRequired: true })
    return {
      ok: true,
      mfaRequired: false,
      mfaSetupRequired: true,
      mustChangePassword: user.mustChangePassword,
    }
  }

  if (mfaRequired) {
    await createMfaPendingSession(event, user.id)
    return {
      ok: true,
      mfaRequired: true,
      mustChangePassword: user.mustChangePassword,
    }
  }

  await createSession(event, user.id)
  await auditLog(event, 'login.password.success', user.id)

  return {
    ok: true,
    mfaRequired: false,
    mfaSetupRequired: false,
    mustChangePassword: user.mustChangePassword,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      isMainAdmin: user.isMainAdmin,
    },
  }
})