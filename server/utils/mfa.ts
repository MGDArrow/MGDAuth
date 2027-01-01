import { TOTP } from 'otpauth'
import QRCode from 'qrcode'

/**
 * Issuer для TOTP-меток в приложении-аутентификаторе.
 *
 * Приоритет:
 *   1. TOTP_ISSUER — явная настройка именно для TOTP
 *   2. APP_NAME    — общее имя приложения
 *   3. WEBAUTHN_RP_NAME — обратная совместимость со старыми установками
 *   4. 'MGD Auth'  — дефолт
 *
 * Использование WEBAUTHN_RP_NAME как fallback — семантически неверно
 * (это имя RP для WebAuthn), но мы держим его, чтобы уже настроенные
 * инсталляции не потеряли лейблы в аутентификаторах.
 */
function getTotpIssuer(): string {
  return (
    process.env.TOTP_ISSUER ||
    process.env.APP_NAME ||
    process.env.WEBAUTHN_RP_NAME ||
    'MGD Auth'
  )
}

export function generateTotpSecret(label: string) {
  const totp = new TOTP({
    issuer: getTotpIssuer(),
    label,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  })

  return {
    secret: totp.secret.base32,
    otpauthUrl: totp.toString(),
  }
}

export async function generateTotpQr(otpauthUrl: string): Promise<string> {
  return QRCode.toDataURL(otpauthUrl, { width: 240, margin: 1 })
}

export function verifyTotpCode(secret: string, code: string, label: string): boolean {
  const totp = new TOTP({
    issuer: getTotpIssuer(),
    label,
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret,
  })

  // window: 1 — допускаем предыдущий/следующий 30-секундный интервал
  const delta = totp.validate({ token: code, window: 1 })
  return delta !== null
}

export async function userHasMfa(userId: string): Promise<boolean> {
  const [totp, passkeys] = await Promise.all([
    prisma.totpCredential.findFirst({ where: { userId, verified: true } }),
    prisma.passkeyCredential.count({ where: { userId } }),
  ])
  return !!totp || passkeys > 0
}