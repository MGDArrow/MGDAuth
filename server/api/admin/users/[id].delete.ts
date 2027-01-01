export default defineEventHandler(async (event) => {
  const session = await requireAdmin(event)

  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  if (id === session.user.id) {
    throw createError({ statusCode: 400, message: 'Нельзя удалить собственный аккаунт' })
  }

  const target = await prisma.user.findUnique({ where: { id } })
  if (!target) throw createError({ statusCode: 404, message: 'Not found' })

  if (target.isMainAdmin) {
    const remaining = await prisma.user.count({
      where: { isMainAdmin: true, isActive: true, id: { not: id } },
    })
    if (remaining === 0) {
      throw createError({
        statusCode: 400,
        message: 'Нельзя удалить последнего главного администратора',
      })
    }
  }

  await prisma.user.delete({ where: { id } })

  await auditLog(event, 'admin.user.deleted', null, {
    deletedUserId: id,
    email: target.email,
    deletedBy: session.user.id,
  })

  return { ok: true }
})