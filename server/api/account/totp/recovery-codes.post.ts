export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const body = await readBody(event)
  const code = String(body?.code || '').trim()

  const cred = await prisma.totpCredential.findUnique({
    where: { userId: session.user.id },
  })
  if (!cred || !cred.verified) {
    throw createError({ statusCode: 400, message: 'TOTP не настроен' })
  }

  const label = session.user.email || session.user.name || session.user.id
  if (!verifyTotpCode(cred.secret, code, label)) {
    throw createError({ statusCode: 401, message: 'Неверный код' })
  }

  // 10 кодов вида XXXX-XXXX-XXXX — 12 hex-символов = 48 бит энтропии
  // на код. Для одноразового резервного кода этого достаточно.
  // Хешируем «сырые» 12 hex-символов (без дефисов) — при верификации
  // код нормализуется так же: code.toUpperCase().replace(/[^A-F0-9]/g, '').
  const codes: string[] = []
  const hashes: string[] = []
  for (let i = 0; i < 10; i++) {
    const raw = randomToken(6).toUpperCase() // 6 байт = 12 hex-символов
    const pretty = `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`
    codes.push(pretty)
    hashes.push(hashToken(raw))
  }

  await prisma.totpCredential.update({
    where: { userId: session.user.id },
    data: { recoveryCodes: hashes },
  })

  await auditLog(event, 'mfa.totp.recovery.generated', session.user.id)
  return { codes }
})