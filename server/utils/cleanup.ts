import { SIGNING_KEY_GRACE_MS } from './jwt'

const DAY = 24 * 60 * 60 * 1000

export const CLEANUP = {
  AUTH_CODES_RETENTION_MS: 60 * 60 * 1000, // 1 ч после истечения
  REFRESH_TOKENS_RETENTION_MS: 30 * DAY, // 30 дн после истечения/отзыва
  AUDIT_LOGS_RETENTION_MS: 180 * DAY, // 180 дн
} as const

export interface CleanupStats {
  sessions: number
  mfaSessions: number
  resetTokens: number
  emailTokens: number
  pendingAuth: number
  authCodes: number
  refreshTokens: number
  auditLogs: number
  signingKeys: number
}

export async function runCleanup(now = new Date()): Promise<CleanupStats> {
  const authCodesCutoff = new Date(now.getTime() - CLEANUP.AUTH_CODES_RETENTION_MS)
  const refreshCutoff = new Date(now.getTime() - CLEANUP.REFRESH_TOKENS_RETENTION_MS)
  const auditCutoff = new Date(now.getTime() - CLEANUP.AUDIT_LOGS_RETENTION_MS)
  const keyCutoff = new Date(now.getTime() - SIGNING_KEY_GRACE_MS)

  const [
    sessions,
    mfaSessions,
    resetTokens,
    emailTokens,
    pendingAuth,
    authCodes,
    refreshTokens,
    auditLogs,
    signingKeys,
  ] = await Promise.all([
    // Просроченные, короткоживущие — удаляем сразу
    prisma.session.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.mfaPendingSession.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.emailVerificationToken.deleteMany({ where: { expiresAt: { lt: now } } }),
    prisma.pendingAuthorization.deleteMany({ where: { expiresAt: { lt: now } } }),

    // Auth-коды держим 1 час после истечения (для аудита/отладки)
    prisma.authorizationCode.deleteMany({
      where: { expiresAt: { lt: authCodesCutoff } },
    }),

    // Refresh-токены — 30 дней после истечения или отзыва
    prisma.refreshToken.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: refreshCutoff } },
          { revokedAt: { lt: refreshCutoff } },
        ],
      },
    }),

    // Audit-log — 180 дней
    prisma.auditLog.deleteMany({
      where: { createdAt: { lt: auditCutoff } },
    }),

    // Signing keys — деактивируем после grace-периода
    prisma.signingKey.updateMany({
      where: {
        active: true,
        current: false,
        deactivatedAt: { lt: keyCutoff },
      },
      data: { active: false },
    }),
  ])

  return {
    sessions: sessions.count,
    mfaSessions: mfaSessions.count,
    resetTokens: resetTokens.count,
    emailTokens: emailTokens.count,
    pendingAuth: pendingAuth.count,
    authCodes: authCodes.count,
    refreshTokens: refreshTokens.count,
    auditLogs: auditLogs.count,
    signingKeys: signingKeys.count,
  }
}