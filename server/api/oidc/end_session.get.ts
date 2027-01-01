export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const postLogoutRedirect =
    typeof query.post_logout_redirect_uri === 'string' ? query.post_logout_redirect_uri : null

  await destroySession(event)
  await destroyMfaPendingSession(event)

  if (postLogoutRedirect) {
    // Проверяем, что URI зарегистрирован в каком-нибудь активном сайте
    const sites = await prisma.site.findMany({ where: { isActive: true } })
    for (const site of sites) {
      if (site.redirectUris.includes(postLogoutRedirect)) {
        return sendRedirect(event, postLogoutRedirect)
      }
    }
  }

  return sendRedirect(event, '/')
})