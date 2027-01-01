export default defineEventHandler(async (event) => {
  const session = await requireAdmin(event)

  const query = getQuery(event)
  const format = (query.format as string) || 'json'
  const from = query.from ? new Date(String(query.from)) : null
  const to = query.to ? new Date(String(query.to)) : null

  if (from && isNaN(from.getTime())) {
    throw createError({ statusCode: 400, message: 'Invalid from' })
  }
  if (to && isNaN(to.getTime())) {
    throw createError({ statusCode: 400, message: 'Invalid to' })
  }

  const where: any = {}
  if (from || to) {
    where.createdAt = {}
    if (from) where.createdAt.gte = from
    if (to) where.createdAt.lte = to
  }

  const logs = await prisma.auditLog.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 50000, // safety cap
    include: { user: { select: { id: true, email: true, name: true } } },
  })

  await auditLog(event, 'admin.audit.exported', session.user.id, {
    format,
    count: logs.length,
    from: from?.toISOString(),
    to: to?.toISOString(),
  })

  const stamp = new Date().toISOString().slice(0, 10)

  if (format === 'csv') {
    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const header =
      'id,createdAt,action,userId,userEmail,userName,ip,userAgent,metadata\n'
    const rows = logs.map((l) =>
      [
        esc(l.id),
        esc(l.createdAt.toISOString()),
        esc(l.action),
        esc(l.userId || ''),
        esc(l.user?.email || ''),
        esc(l.user?.name || ''),
        esc(l.ip || ''),
        esc(l.userAgent || ''),
        esc(l.metadata ? JSON.stringify(l.metadata) : ''),
      ].join(','),
    )

    setHeader(event, 'Content-Type', 'text/csv; charset=utf-8')
    setHeader(event, 'Content-Disposition', `attachment; filename="audit-${stamp}.csv"`)
    return '\uFEFF' + header + rows.join('\n') // BOM для Excel
  }

  setHeader(event, 'Content-Type', 'application/json; charset=utf-8')
  setHeader(event, 'Content-Disposition', `attachment; filename="audit-${stamp}.json"`)
  return logs
})