export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  await rateLimitOrThrow(event, `pwd-confirm:ip:${ip}`, 10, 15 * 60_000,
    'Слишком много попыток.')

  const body = await readBody(event)
  const token = String(body?.token || '')
  const newPassword = String(body?.password || '')

  if (!token || !newPassword) {
    throw createError({ statusCode: 400, message: 'Заполните все поля' })
  }
  await assertPasswordPolicy(newPassword)

  const tokenHash = hashToken(token)
  const reset = await prisma.passwordResetToken.findUnique({ where: { tokenHash } })

  if (!reset || reset.usedAt || reset.expiresAt < new Date()) {
    throw createError({ statusCode: 400, message: 'Ссылка недействительна или истекла' })
  }

  const result = await prisma.passwordResetToken.updateMany({
    where: { id: reset.id, usedAt: null },
    data: { usedAt: new Date() },
  })
  if (result.count !== 1) {
    throw createError({ statusCode: 400, message: 'Ссылка уже использована' })
  }

  await prisma.user.update({
    where: { id: reset.userId },
    data: {
      passwordHash: await hashPassword(newPassword),
      passwordChangedAt: new Date(),
      mustChangePassword: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  })

  // Закрываем все сессии
  await prisma.session.deleteMany({ where: { userId: reset.userId } })

  await auditLog(event, 'password.reset.completed', reset.userId)

  // Уведомление (fire-and-forget)
  const user = await prisma.user.findUnique({
    where: { id: reset.userId },
    select: { email: true },
  })
  if (user?.email) {
    fireSecurityNotification(event, user.email, 'password.reset')
  }

  return { ok: true }
})