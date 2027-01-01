const REFRESH_TTL_MS =
  Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30) * 24 * 60 * 60 * 1000

export async function createRefreshToken(userId: string, siteId: string, scope: string) {
  const token = randomToken(48)
  const tokenHash = hashToken(token)

  await prisma.refreshToken.create({
    data: { tokenHash, userId, siteId, scope, expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
  })

  return token
}

export async function revokeAllUserSiteRefreshTokens(userId: string, siteId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, siteId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

/**
 * Отзывает все активные refresh-токены пользователя на всех сайтах.
 * Используется при logout и удалении аккаунта — чтобы клиентские сайты
 * не могли продолжать получать новые access-токены после выхода.
 */
export async function revokeAllUserRefreshTokens(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

/**
 * Атомарно помечает refresh-token как использованный.
 * Обнаруживает replay: если токен уже использован — отзывает все токены
 * пользователя на этот сайт и бросает invalid_grant.
 */
export async function consumeRefreshToken(token: string, siteId: string) {
  const tokenHash = hashToken(token)
  const record = await prisma.refreshToken.findUnique({ where: { tokenHash } })

  if (!record) throw new Error('invalid_grant')
  if (record.siteId !== siteId) throw new Error('invalid_grant')
  if (record.expiresAt < new Date()) throw new Error('invalid_grant')
  if (record.revokedAt) throw new Error('invalid_grant')

  // Replay: токен уже использован ранее
  if (record.usedAt) {
    await revokeAllUserSiteRefreshTokens(record.userId, record.siteId)
    throw new Error('invalid_grant')
  }

  // Атомарно: помечаем usedAt только если он ещё null
  const result = await prisma.refreshToken.updateMany({
    where: { id: record.id, usedAt: null, revokedAt: null },
    data: { usedAt: new Date() },
  })

  if (result.count !== 1) {
    // Проиграли гонку — другой запрос успел потребить
    await revokeAllUserSiteRefreshTokens(record.userId, record.siteId)
    throw new Error('invalid_grant')
  }

  return record
}