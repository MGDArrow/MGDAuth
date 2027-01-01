export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  if (session.user.isMainAdmin) {
    throw createError({
      statusCode: 400,
      message: 'Главный администратор не может удалить себя',
    })
  }

  const body = await readBody(event)
  const password = String(body?.password || '')
  const confirm = String(body?.confirm || '')

  if (confirm !== 'DELETE') {
    throw createError({ statusCode: 400, message: 'Введите DELETE для подтверждения' })
  }

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) throw createError({ statusCode: 404, message: 'Not found' })

  if (user.passwordHash) {
    if (!password) throw createError({ statusCode: 400, message: 'Введите пароль' })
    const valid = await verifyPassword(password, user.passwordHash)
    if (!valid) throw createError({ statusCode: 401, message: 'Неверный пароль' })
  }

  // AuditLog.user → User с onDelete: SetNull — после удаления userId
  // в записи обнулится. Кладём email в metadata, чтобы аудит-след
  // сохранил информацию о том, чей это был аккаунт.
  await auditLog(event, 'account.deleted', session.user.id, {
    email: session.user.email,
    name: session.user.name,
  })

  await prisma.user.delete({ where: { id: session.user.id } })
  await destroySession(event)

  return { ok: true }
})