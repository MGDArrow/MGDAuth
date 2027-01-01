export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  // Если TOTP уже верифицирован — не даём перезаписать секрет без
  // подтверждения текущим кодом. Иначе украденная сессия = захват MFA.
  const existing = await prisma.totpCredential.findUnique({
    where: { userId: session.user.id },
  })

  if (existing?.verified) {
    throw createError({
      statusCode: 400,
      message:
        'TOTP уже настроен. Для смены устройства сначала отключите TOTP в этом разделе.',
    })
  }

  const label = session.user.email || session.user.name || session.user.id
  const { secret, otpauthUrl } = generateTotpSecret(label)
  const qr = await generateTotpQr(otpauthUrl)

  await prisma.totpCredential.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id, secret, verified: false },
    update: { secret, verified: false, verifiedAt: null },
  })

  return { secret, otpauthUrl, qr }
})