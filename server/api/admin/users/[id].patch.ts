export default defineEventHandler(async (event) => {
  const session = await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const body = await readBody(event)
  const data: Record<string, any> = {}

  if (typeof body.name === 'string') data.name = body.name
  if (typeof body.isActive === 'boolean') data.isActive = body.isActive
  if (typeof body.isMainAdmin === 'boolean') data.isMainAdmin = body.isMainAdmin

  let passwordChanged = false
  await assertPasswordPolicy(body.password)
  if (typeof body.password === 'string' && body.password) {
    data.passwordHash = await hashPassword(body.password)
    data.passwordChangedAt = new Date()
    passwordChanged = true
  }

  // Защита от снятия/деактивации последнего главного админа
  if (data.isMainAdmin === false || data.isActive === false) {
    const target = await prisma.user.findUnique({ where: { id } })
    if (!target) throw createError({ statusCode: 404, message: 'Not found' })

    if (target.isMainAdmin && (data.isMainAdmin === false || data.isActive === false)) {
      const remaining = await prisma.user.count({
        where: { isMainAdmin: true, isActive: true, id: { not: id } },
      })
      if (remaining === 0) {
        throw createError({
          statusCode: 400,
          message: 'Нельзя снять или деактивировать последнего главного администратора',
        })
      }
    }
  }

  const updated = await prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      isMainAdmin: true,
      isActive: true,
    },
  })

  // При смене пароля админом — закрываем все сессии этого пользователя
  if (passwordChanged) {
    await prisma.session.deleteMany({ where: { userId: id } })
  }

  await auditLog(event, 'admin.user.updated', id, {
    updatedBy: session.user.id,
    changes: Object.keys(data),
    passwordChanged,
  })

  return updated
})