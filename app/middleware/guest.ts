/**
 * Пропускает только неавторизованных пользователей.
 * Если пользователь уже вошёл — редиректит на return_to (или /).
 *
 * Используется на /login и /register, чтобы не показывать форму
 * входа уже залогиненному пользователю (в т.ч. на SSR).
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser } = useAuth()
  if (!user.value) await fetchUser()

  if (user.value) {
    const rt = to.query.return_to
    const target = typeof rt === 'string' && rt.startsWith('/') ? rt : '/'
    return navigateTo(target)
  }
})