export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser } = useAuth()
  if (!user.value) await fetchUser()

  if (!user.value) {
    return navigateTo(`/login?return_to=${encodeURIComponent(to.fullPath)}`)
  }
  if (!user.value.isMainAdmin) return navigateTo('/')

  if (user.value.mustChangePassword) {
    return navigateTo(
      `/force-password?return_to=${encodeURIComponent(to.fullPath)}`,
    )
  }

  // Проверка TOTP. На SSR важно использовать useRequestFetch — обычный $fetch
  // не пробрасывает cookie, что приводило к 401 и редиректу на /login при
  // прямом заходе на /admin (hard reload).
  try {
    const requestFetch = useRequestFetch()
    const profile = await requestFetch<{ hasTotp: boolean }>('/api/account/profile')
    if (!profile.hasTotp) {
      return navigateTo(
        `/settings/security?mfaRequired=1&return_to=${encodeURIComponent(to.fullPath)}`,
      )
    }
  } catch (e: any) {
    if (e?.statusCode === 401) {
      return navigateTo(`/login?return_to=${encodeURIComponent(to.fullPath)}`)
    }
    // Прочие ошибки (сеть, 500) — не блокируем загрузку страницы.
    console.error('[admin middleware] failed to check MFA:', e)
  }
})