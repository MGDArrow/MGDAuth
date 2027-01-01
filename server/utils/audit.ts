import type { H3Event } from 'h3'
import { getRequestIP } from 'h3'

export type AuditAction =
  | 'login.password.success'
  | 'login.password.failed'
  | 'login.account.locked'
  | 'login.account.unlocked'
  | 'login.oauth.success'
  | 'login.oauth.failed'
  | 'login.mfa.success'
  | 'login.mfa.failed'
  | 'login.passkey.success'
  | 'login.passkey.failed'
  | 'logout'
  | 'token.issued'
  | 'token.refreshed'
  | 'token.refresh_failed'
  | 'token.revoked'
  | 'consent.granted'
  | 'consent.revoked'
  | 'consent.revoked.by.user'
  | 'user.registered'
  | 'admin.user.created'
  | 'admin.user.updated'
  | 'admin.user.deleted'
  | 'admin.site.created'
  | 'admin.site.updated'
  | 'admin.site.deleted'
  | 'admin.access.granted'
  | 'admin.access.revoked'
  | 'admin.key.rotated'
  | 'admin.force_logout_all'
  | 'admin.audit.exported'
  | 'admin.dcr.created'
  | 'mfa.totp.enabled'
  | 'mfa.totp.disabled'
  | 'mfa.totp.recovery.generated'
  | 'mfa.totp.recovery.used'
  | 'mfa.passkey.added'
  | 'mfa.passkey.removed'
  | 'password.changed'
  | 'password.reset.requested'
  | 'password.reset.completed'
  | 'email.verified'
  | 'email.verification.sent'
  | 'email.verification.failed'
  | 'session.revoked'
  | 'account.deleted'

export async function auditLog(
  event: H3Event,
  action: AuditAction,
  userId?: string | null,
  metadata?: Record<string, any> | null,
) {
  try {
    let cleanMeta = metadata
    if (metadata && typeof metadata.email === 'string') {
      const { email, ...rest } = metadata
      cleanMeta = { ...rest, emailHash: hashToken(email.toLowerCase()).slice(0, 16) }
    }

    await prisma.auditLog.create({
      data: {
        action,
        userId: userId || null,
        metadata: cleanMeta ?? undefined,
        ip: getRequestIP(event) || null,
        userAgent: getHeader(event, 'user-agent') || null,
      },
    })
  } catch (err) {
    console.error('[audit] failed to write log:', err)
  }
}