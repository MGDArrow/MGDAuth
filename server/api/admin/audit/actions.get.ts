export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const actions = await prisma.auditLog.findMany({
    distinct: ['action'],
    select: { action: true },
    orderBy: { action: 'asc' },
  })

  return actions.map((a) => a.action)
})