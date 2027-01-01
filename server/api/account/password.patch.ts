export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const body = await readBody(event)
  const { currentPassword, newPassword } = body || {}

  if (!currentPassword || !newPassword) {
    throw createError({ statusCode: 400, message: 'Заполните все поля' })
  }

  await assertPasswordPolicy(String(newPassword))

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user?.passwordHash) {
    throw createError({ statusCode: 400, message: 'Пароль не установлен' })
  }

  const valid = await verifyPassword(String(currentPassword), user.passwordHash)
  if (!valid) {
    throw createError({ statusCode: 401, message: 'Неверный текущий пароль' })
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      passwordHash: await hashPassword(String(newPassword)),
      passwordChangedAt: new Date(),
    },
  })

  const currentToken = getCookie(event, SESSION_COOKIE_NAME)
  if (currentToken) {
    const currentHash = hashToken(currentToken)
    await prisma.session.deleteMany({
      where: {
        userId: session.user.id,
        tokenHash: { not: currentHash },
      },
    })
  }

  await auditLog(event, 'password.changed', session.user.id)
  fireSecurityNotification(event, session.user.email, 'password.changed')

  return { ok: true }
})