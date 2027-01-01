/**
 * Mail-провайдер с приоритетами:
 *   1. Resend — если есть RESEND_API_KEY
 *   2. SMTP   — если есть SMTP_HOST (через nodemailer)
 *   3. Console — dev-фолбэк (печатает в лог)
 *
 * ENV переменные:
 *   RESEND_API_KEY   — ключ Resend (resend.com)
 *   SMTP_HOST        — SMTP сервер
 *   SMTP_PORT        — порт (по умолчанию 587)
 *   SMTP_SECURE      — 'true' | 'ssl' | '1' | 'yes' → implicit TLS (обычно порт 465)
 *                      'false' | '0' | 'no' | пусто → STARTTLS (обычно порт 587)
 *   SMTP_USER        — логин (для Яндекса — полный email, не просто логин)
 *   SMTP_PASSWORD    — пароль приложения
 *   MAIL_FROM        — отправитель ('MGD Auth <noreply@mgd-auth.local>')
 *
 * Production: наличие хотя бы одного провайдера обязательно.
 * Проверяется в плагине `server/plugins/mail-check.ts` при старте.
 */

export interface MailOptions {
  to: string
  subject: string
  text: string
  html?: string
}

interface MailProvider {
  name: string
  send(options: MailOptions): Promise<void>
}

let cachedProvider: MailProvider | null = null

/** Разбирает SMTP_SECURE в boolean. Учитывает 'SSL', 'true', '1', 'yes', 'TRUE' и т.д. */
function parseSecure(env: string | undefined): boolean {
  if (!env) return false
  const v = env.trim().toLowerCase()
  return v === 'true' || v === 'ssl' || v === 'tls' || v === '1' || v === 'yes'
}

function pickProvider(): MailProvider {
  if (cachedProvider) return cachedProvider

  // ─── Resend ───────────────────────────────────────────────
  if (process.env.RESEND_API_KEY) {
    cachedProvider = {
      name: 'resend',
      async send(options) {
        const { Resend } = await import('resend')
        const resend = new Resend(process.env.RESEND_API_KEY!)
        const from = process.env.MAIL_FROM || 'MGD Auth <onboarding@resend.dev>'
        const { error } = await resend.emails.send({
          from,
          to: options.to,
          subject: options.subject,
          text: options.text,
          ...(options.html ? { html: options.html } : {}),
        })
        if (error) throw new Error(error.message)
      },
    }
    return cachedProvider
  }

  // ─── SMTP ─────────────────────────────────────────────────
  if (process.env.SMTP_HOST) {
    cachedProvider = {
      name: 'smtp',
      async send(options) {
        const nodemailer = await import('nodemailer')
        const port = Number(process.env.SMTP_PORT || 587)
        const secure = parseSecure(process.env.SMTP_SECURE)

        // Предупреждение о типичной ошибке конфигурации
        if (port === 465 && !secure) {
          console.warn(
            '[mail:smtp] SMTP_PORT=465 без SMTP_SECURE=true — подключение, скорее всего, упадёт. Установите SMTP_SECURE=SSL или SMTP_SECURE=true.',
          )
        }

        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port,
          secure,
          auth: process.env.SMTP_USER
            ? {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASSWORD,
              }
            : undefined,
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
          socketTimeout: 20_000,
        })

        const from = process.env.MAIL_FROM || 'MGD Auth <noreply@mgd-auth.local>'
        await transporter.sendMail({
          from,
          to: options.to,
          subject: options.subject,
          text: options.text,
          html: options.html,
        })
      },
    }
    return cachedProvider
  }

  // ─── Console fallback ────────────────────────────────────
  cachedProvider = {
    name: 'console',
    async send(options) {
      console.log('\n─────────── [mail:console] ───────────')
      console.log('To:      ', options.to)
      console.log('Subject: ', options.subject)
      console.log('Body:\n' + options.text)
      if (options.html) console.log('HTML:\n' + options.html)
      console.log('──────────────────────────────────────\n')
    },
  }
  return cachedProvider
}

export async function sendEmail(
  options: MailOptions,
): Promise<{ ok: boolean; provider: string; error?: string }> {
  const provider = pickProvider()
  try {
    await provider.send(options)
    return { ok: true, provider: provider.name }
  } catch (err) {
    const message = (err as Error).message
    console.error(`[mail:${provider.name}] failed to send to ${options.to}:`, message)
    return { ok: false, provider: provider.name, error: message }
  }
}

export function getMailProviderName(): string {
  return pickProvider().name
}

/**
 * В production требует наличия хотя бы одного провайдера (Resend/SMTP).
 * Вызывается из плагина на старте — чтобы приложение не «поднялось»
 * с молча неработающей почтой.
 */
export function assertMailProviderConfigured(): void {
  if (process.env.NODE_ENV !== 'production') return
  if (!process.env.RESEND_API_KEY && !process.env.SMTP_HOST) {
    throw new Error(
      '[mail] Production требует RESEND_API_KEY или SMTP_HOST. ' +
        'Приложение не может отправлять письма (верификация, сброс пароля).',
    )
  }
}

/**
 * Версия sendEmail, которая бросает 500 при неудаче.
 * Использовать в эндпоинтах, где успех отправки критичен
 * (регистрация, resend verification).
 */
export async function sendEmailOrThrow(options: MailOptions): Promise<{ provider: string }> {
  const result = await sendEmail(options)
  if (!result.ok) {
    console.error(`[mail] sendEmail failed: ${result.error}`)
    throw createError({
      statusCode: 500,
      message:
        'Не удалось отправить письмо. Попробуйте позже или обратитесь к администратору.',
    })
  }
  return { provider: result.provider }
}