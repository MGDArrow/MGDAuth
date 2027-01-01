export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const body = await readBody(event)
  const code = String(body?.code || '')

  const cred = await prisma.totpCredential.findUnique({
    where: { userId: session.user.id },
  })
  if (!cred) return { ok: true }

  const label = session.user.email || session.user.name || session.user.id
  const valid = verifyTotpCode(cred.secret, code, label)
  if (!valid) throw createError({ statusCode: 400, message: 'Неверный код' })

  await prisma.totpCredential.delete({ where: { userId: session.user.id } })
  await auditLog(event, 'mfa.totp.disabled', session.user.id)

  // Уведомление (fire-and-forget)
  fireSecurityNotification(event, session.user.email, 'mfa.disabled')

  return { ok: true }
})