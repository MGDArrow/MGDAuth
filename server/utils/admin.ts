import type { H3Event } from 'h3'

/**
 * Полная проверка для админ-панели:
 *  - сессия
 *  - isMainAdmin
 *  - пароль сменён (mustChangePassword = false)
 *  - TOTP включён
 */
export async function requireAdmin(event: H3Event) {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })
  if (!session.user.isMainAdmin) throw createError({ statusCode: 403, message: 'Forbidden' })

  if (session.user.mustChangePassword) {
    throw createError({
      statusCode: 403,
      message: 'Сначала смените пароль',
      data: { code: 'PASSWORD_CHANGE_REQUIRED' },
    })
  }

  const totp = await prisma.totpCredential.findUnique({
    where: { userId: session.user.id },
    select: { verified: true },
  })
  if (!totp?.verified) {
    throw createError({
      statusCode: 403,
      message: 'Для доступа к админ-панели включите TOTP в настройках безопасности',
      data: { code: 'MFA_SETUP_REQUIRED' },
    })
  }

  return session
}

/**
 * Облегчённая проверка для страниц/эндпоинтов, доступных главному
 * администратору во время первичной настройки (download, bootstrap):
 *  - сессия
 *  - isMainAdmin
 *
 * НЕ проверяет MFA и mustChangePassword — чтобы админ мог скачать
 * клиентские файлы, даже если он ещё не настроил TOTP.
 */
export async function requireMainAdmin(event: H3Event) {
  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })
  if (!session.user.isMainAdmin) throw createError({ statusCode: 403, message: 'Forbidden' })
  return session
}