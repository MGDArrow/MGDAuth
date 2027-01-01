export default defineEventHandler(async (event) => {
  const session = await getSession(event)
  if (session) {
    await auditLog(event, 'logout', session.user.id)
    // Отзываем все refresh-токены пользователя — чтобы клиентские сайты
    // не могли продолжать получать новые access-токены после logout.
    await revokeAllUserRefreshTokens(session.user.id)
  }
  await destroySession(event)
  await destroyMfaPendingSession(event)
  return { ok: true }
})