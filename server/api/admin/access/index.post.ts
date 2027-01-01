export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const body = await readBody(event)
  const { userId, siteId, role } = body || {}

  if (!userId || !siteId || !['USER', 'MANAGER', 'ADMIN'].includes(role)) {
    throw createError({ statusCode: 400, message: 'Некорректные данные' })
  }

  const assignment = await prisma.userSiteRole.upsert({
    where: { userId_siteId: { userId, siteId } },
    create: { userId, siteId, role },
    update: { role },
  })

  await auditLog(event, 'admin.access.granted', userId, {
    siteId,
    role,
    assignmentId: assignment.id,
  })

  return assignment
})