export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const OLD_EMAIL = session.user.email

  const body = await readBody(event)
  const { name, email, phone, currentPassword } = body || {}

  const data: Record<string, any> = {}

  if (typeof name === 'string') {
    data.name = name.trim() || null
  }

  if (typeof phone === 'string') {
    const p = phone.trim()
    if (!p) {
      data.phone = null
    } else if (!/^[+\d][\d\s\-()]{6,19}$/.test(p)) {
      throw createError({ statusCode: 400, message: 'Некорректный телефон' })
    } else {
      data.phone = p
    }
  }

  if (
    typeof email === 'string' &&
    email.trim().toLowerCase() !== (OLD_EMAIL || '').toLowerCase()
  ) {
    const normalizedEmail = email.trim().toLowerCase()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(normalizedEmail)) {
      throw createError({ statusCode: 400, message: 'Некорректный email' })
    }

    if (!currentPassword) {
      throw createError({
        statusCode: 400,
        message: 'Для смены email введите текущий пароль',
      })
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id } })
    if (!user?.passwordHash) {
      throw createError({
        statusCode: 400,
        message: 'Пароль не установлен. Обратитесь к администратору.',
      })
    }

    const valid = await verifyPassword(String(currentPassword), user.passwordHash)
    if (!valid) {
      throw createError({ statusCode: 401, message: 'Неверный пароль' })
    }

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existing && existing.id !== session.user.id) {
      throw createError({ statusCode: 400, message: 'Email уже используется' })
    }

    data.email = normalizedEmail
    data.emailVerified = false
  }

  if (Object.keys(data).length === 0) {
    return { ok: true }
  }

  await prisma.user.update({ where: { id: session.user.id }, data })

  // Уведомление на СТАРЫЙ email — если он был изменён
  if (data.email && OLD_EMAIL) {
    fireSecurityNotification(event, OLD_EMAIL, 'email.changed', {
      newEmail: data.email,
    })
  }

  return { ok: true }
})