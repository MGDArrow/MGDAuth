// server/api/oidc/end_session.get.ts
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const postLogoutRedirect =
    typeof query.post_logout_redirect_uri === 'string'
      ? query.post_logout_redirect_uri
      : null

  await destroySession(event)
  await destroyMfaPendingSession(event)

  if (postLogoutRedirect) {
    const sites = await prisma.site.findMany({ where: { isActive: true } })

    // 1. Точное совпадение с зарегистрированным redirect_uri
    for (const site of sites) {
      if (site.redirectUris.includes(postLogoutRedirect)) {
        return sendRedirect(event, postLogoutRedirect)
      }
    }

    // 2. Совпадение origin (нужно, чтобы после logout вернуть
    //    пользователя на главную сайта, а не только на callback)
    let logoutOrigin: string | null = null
    try {
      logoutOrigin = new URL(postLogoutRedirect).origin
    } catch {}

    if (logoutOrigin) {
      for (const site of sites) {
        for (const uri of site.redirectUris) {
          try {
            if (new URL(uri).origin === logoutOrigin) {
              return sendRedirect(event, postLogoutRedirect)
            }
          } catch {}
        }
      }
    }
  }

  return sendRedirect(event, '/')
})