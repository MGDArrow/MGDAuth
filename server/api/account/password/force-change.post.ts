export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })
  if (!session.user.mustChangePassword) {
    throw createError({ statusCode: 400, message: 'Смена пароля не требуется' })
  }

  const body = await readBody(event)
  const newPassword = String(body?.password || '')
  await assertPasswordPolicy(newPassword)

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      passwordHash: await hashPassword(newPassword),
      passwordChangedAt: new Date(),
      mustChangePassword: false,
    },
  })

  await auditLog(event, 'password.changed', session.user.id, { forced: true })

  // Уведомление (fire-and-forget)
  fireSecurityNotification(event, session.user.email, 'password.changed', { forced: true })

  return { ok: true }
})