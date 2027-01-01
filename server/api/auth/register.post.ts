export default defineEventHandler(async (event) => {
  if (process.env.DISABLE_REGISTRATION === 'true') {
    throw createError({ statusCode: 403, message: 'Регистрация отключена' })
  }

  const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
  await rateLimitOrThrow(event, `register:ip:${ip}`, 5, 60 * 60_000,
    'Слишком много попыток регистрации. Попробуйте позже.')

  const body = await readBody(event)
  const { email, password, name, phone } = body || {}

  if (!email || !password) {
    throw createError({ statusCode: 400, message: 'Email и пароль обязательны' })
  }
  await assertPasswordPolicy(String(password))

  const normalizedEmail = String(email).trim().toLowerCase()
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(normalizedEmail)) {
    throw createError({ statusCode: 400, message: 'Некорректный email' })
  }

  let normalizedPhone: string | null = null
  if (phone) {
    const p = String(phone).trim()
    if (p) {
      if (!/^[+\d][\d\s\-()]{6,19}$/.test(p)) {
        throw createError({ statusCode: 400, message: 'Некорректный телефон' })
      }
      normalizedPhone = p
    }
  }

  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
  if (existing) {
    throw createError({ statusCode: 400, message: 'Email уже используется' })
  }

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      name: name ? String(name).trim() || null : null,
      phone: normalizedPhone,
      passwordHash: await hashPassword(String(password)),
      emailVerified: false,
      isActive: true,
    },
    select: { id: true, email: true, name: true, phone: true },
  })

  try {
    await sendEmailVerification(event, user.id, normalizedEmail)
  } catch (err) {
    // Откатываем пользователя, иначе он «застрянет»:
    // повторная регистрация упадёт с «email уже используется».
    await auditLog(event, 'email.verification.failed', user.id, {
      email: normalizedEmail,
    })
    await prisma.user.delete({ where: { id: user.id } }).catch(() => {})
    throw err
  }

  await createSession(event, user.id)
  await auditLog(event, 'user.registered', user.id, { email: normalizedEmail })

  return user
})

async function sendEmailVerification(event: any, userId: string, email: string) {
  const token = randomToken(32)
  const tokenHash = hashToken(token)

  await prisma.emailVerificationToken.create({
    data: {
      userId,
      email,
      tokenHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  })

  const config = useRuntimeConfig(event)
  const verifyUrl = `${config.public.authServerUrl}/verify-email?token=${token}`

  const { provider } = await sendEmailOrThrow({
    to: email,
    subject: 'Подтвердите email — MGD Auth',
    text: `Здравствуйте!\n\nПодтвердите ваш email, перейдя по ссылке:\n${verifyUrl}\n\nСсылка действительна 24 часа.`,
    html: `<p>Здравствуйте!</p><p>Подтвердите ваш email, перейдя по ссылке:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p><p>Ссылка действительна 24 часа.</p>`,
  })

  await auditLog(event, 'email.verification.sent', userId, { email, provider })
}