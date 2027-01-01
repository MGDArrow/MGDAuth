import type { H3Event } from 'h3'
import { getRequestIP } from 'h3'

export type SecurityEvent =
  | 'password.changed'
  | 'password.reset'
  | 'email.changed'
  | 'mfa.enabled'
  | 'mfa.disabled'
  | 'passkey.added'
  | 'passkey.removed'

const SUBJECTS: Record<SecurityEvent, string> = {
  'password.changed': 'Пароль изменён — MGD Auth',
  'password.reset': 'Пароль сброшен — MGD Auth',
  'email.changed': 'Email изменён — MGD Auth',
  'mfa.enabled': 'Двухфакторная аутентификация включена — MGD Auth',
  'mfa.disabled': 'Двухфакторная аутентификация отключена — MGD Auth',
  'passkey.added': 'Добавлен passkey — MGD Auth',
  'passkey.removed': 'Удалён passkey — MGD Auth',
}

function buildText(
  type: SecurityEvent,
  when: string,
  ip: string,
  meta: Record<string, any>,
): string {
  const lines: Record<SecurityEvent, string> = {
    'password.changed': 'Ваш пароль был изменён.',
    'password.reset': 'Ваш пароль был сброшен через форму восстановления.',
    'email.changed': `Email вашей учётной записи был изменён${
      meta.newEmail ? ` на ${meta.newEmail}` : ''
    }.`,
    'mfa.enabled': 'Двухфакторная аутентификация (TOTP) была включена.',
    'mfa.disabled': 'Двухфакторная аутентификация (TOTP) была отключена.',
    'passkey.added': `Passkey добавлен${meta.name ? ` (${meta.name})` : ''}.`,
    'passkey.removed': 'Passkey удалён.',
  }
  return (
    `${lines[type]}\n\n` +
    `Время: ${when}\n` +
    `IP: ${ip}\n\n` +
    `Если это были не вы — немедленно смените пароль и свяжитесь с администратором.`
  )
}

/**
 * Отправляет уведомление. Никогда не бросает — логирует ошибку и возвращает.
 * Полезно для fire-and-forget вызовов.
 */
export async function notifySecurityEvent(
  event: H3Event,
  to: string | null | undefined,
  type: SecurityEvent,
  meta: Record<string, any> = {},
): Promise<void> {
  if (!to) return
  try {
    const ip = getRequestIP(event, { xForwardedFor: true }) || 'unknown'
    const when = new Date().toISOString()
    await sendEmail({
      to,
      subject: SUBJECTS[type],
      text: buildText(type, when, ip, meta),
    })
  } catch (err) {
    console.error('[notify] failed:', err)
  }
}

/**
 * Fire-and-forget версия. Не блокирует ответ.
 */
export function fireSecurityNotification(
  event: H3Event,
  to: string | null | undefined,
  type: SecurityEvent,
  meta: Record<string, any> = {},
): void {
  void notifySecurityEvent(event, to, type, meta)
}