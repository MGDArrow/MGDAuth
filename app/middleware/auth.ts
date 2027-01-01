export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser } = useAuth()
  if (!user.value) await fetchUser()
  if (!user.value) {
    return navigateTo(`/login?return_to=${encodeURIComponent(to.fullPath)}`)
  }
})