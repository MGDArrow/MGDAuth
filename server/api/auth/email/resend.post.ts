export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })
  if (!session.user.email) throw createError({ statusCode: 400, message: 'Email не установлен' })
  if (session.user.emailVerified) return { ok: true, alreadyVerified: true }

  await rateLimitOrThrow(event, `email-resend:${session.user.id}`, 3, 15 * 60_000,
    'Письмо уже отправлено. Проверьте почту.')

  const token = randomToken(32)
  const tokenHash = hashToken(token)

  const tokenRecord = await prisma.emailVerificationToken.create({
    data: {
      userId: session.user.id,
      email: session.user.email,
      tokenHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  })

  const config = useRuntimeConfig(event)
  const verifyUrl = `${config.public.authServerUrl}/verify-email?token=${token}`

  const result = await sendEmail({
    to: session.user.email,
    subject: 'Подтвердите email — MGD Auth',
    text: `Подтвердите email: ${verifyUrl}`,
    html: `<p>Подтвердите email, перейдя по ссылке:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
  })

  if (!result.ok) {
    await prisma.emailVerificationToken.delete({ where: { id: tokenRecord.id } }).catch(() => {})
    console.error(`[email-resend] mail failed: ${result.error}`)
    throw createError({
      statusCode: 500,
      message: 'Не удалось отправить письмо. Попробуйте позже.',
    })
  }

  await auditLog(event, 'email.verification.sent', session.user.id, {
    email: session.user.email,
    provider: result.provider,
  })
  return { ok: true }
})