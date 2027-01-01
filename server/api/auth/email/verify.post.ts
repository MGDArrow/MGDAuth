export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const token = String(body?.token || '')
  if (!token) throw createError({ statusCode: 400, message: 'Missing token' })

  const tokenHash = hashToken(token)
  const record = await prisma.emailVerificationToken.findUnique({ where: { tokenHash } })

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw createError({ statusCode: 400, message: 'Ссылка недействительна или истекла' })
  }

  const result = await prisma.emailVerificationToken.updateMany({
    where: { id: record.id, usedAt: null },
    data: { usedAt: new Date() },
  })
  if (result.count !== 1) throw createError({ statusCode: 400, message: 'Ссылка уже использована' })

  await prisma.user.update({
    where: { id: record.userId },
    data: { emailVerified: true },
  })

  await auditLog(event, 'email.verified', record.userId)
  return { ok: true }
})