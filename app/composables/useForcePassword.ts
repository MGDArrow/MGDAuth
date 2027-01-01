// app/composables/useForcePassword.ts

export function useForcePassword() {
  const route = useRoute()
  const { user, fetchUser } = useAuth()

  const returnTo = computed(() => {
    const v = route.query.return_to
    if (typeof v === 'string' && v.startsWith('/')) return v
    return '/'
  })

  onMounted(async () => {
    if (!user.value) await fetchUser()
    if (user.value && !user.value.mustChangePassword) {
      await navigateTo(returnTo.value)
    }
  })

  const password = ref('')
  const password2 = ref('')
  const error = ref('')
  const passwordError = ref('')
  const password2Error = ref('')
  const loading = ref(false)

  function validate(): boolean {
    passwordError.value = validatePassword(password.value) || ''
    password2Error.value = validatePasswordMatch(password.value, password2.value) || ''
    return !passwordError.value && !password2Error.value
  }

  async function submit() {
    error.value = ''
    if (!validate()) return

    loading.value = true
    try {
      await $fetch('/api/account/password/force-change', {
        method: 'POST',
        body: { password: password.value },
      })
      await fetchUser()
      await navigateTo(returnTo.value)
    } catch (e: any) {
      error.value = e?.data?.message || e?.message || 'Не удалось сменить пароль'
    } finally {
      loading.value = false
    }
  }

  return {
    password, password2, error, passwordError, password2Error,
    loading, submit,
  }
}