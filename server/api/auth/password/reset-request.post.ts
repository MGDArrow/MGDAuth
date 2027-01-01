export default defineEventHandler(async (event) => {
  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  await rateLimitOrThrow(event, `pwd-reset:ip:${ip}`, 5, 15 * 60_000,
    'Слишком много попыток. Попробуйте позже.')

  const body = await readBody(event)
  const email = String(body?.email || '').trim().toLowerCase()
  if (!email) throw createError({ statusCode: 400, message: 'Email обязателен' })

  const user = await prisma.user.findUnique({ where: { email } })

  // Не раскрываем существование пользователя
  if (!user || !user.isActive) {
    return { ok: true }
  }

  await rateLimitOrThrow(event, `pwd-reset:user:${user.id}`, 3, 60 * 60_000,
    'Вы уже запрашивали сброс. Проверьте почту или попробуйте позже.')

  const token = randomToken(32)
  const tokenHash = hashToken(token)

  const tokenRecord = await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  })

  const config = useRuntimeConfig(event)
  const resetUrl = `${config.public.authServerUrl}/reset-password?token=${token}`

  const result = await sendEmail({
    to: email,
    subject: 'Восстановление пароля — MGD Auth',
    text: `Здравствуйте!\n\nДля сброса пароля перейдите:\n${resetUrl}\n\nСсылка действительна 1 час. Если вы не запрашивали — проигнорируйте это письмо.`,
    html: `<p>Здравствуйте!</p><p>Для сброса пароля перейдите по ссылке:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>Ссылка действительна 1 час. Если вы не запрашивали — проигнорируйте.</p>`,
  })

  if (!result.ok) {
    // Удаляем «повисший» токен, чтобы не оставлять валидный, но неотправленный.
    await prisma.passwordResetToken.delete({ where: { id: tokenRecord.id } }).catch(() => {})
    console.error(`[password-reset] mail failed: ${result.error}`)
    // Не бросаем ошибку — чтобы не раскрывать существование пользователя.
  }

  await auditLog(event, 'password.reset.requested', user.id, { email })
  return { ok: true }
})