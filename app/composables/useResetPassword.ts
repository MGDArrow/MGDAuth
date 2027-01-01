// app/composables/useResetPassword.ts

export function useResetPassword() {
  const route = useRoute()
  const token = computed(() => String(route.query.token || ''))

  const password = ref('')
  const password2 = ref('')
  const loading = ref(false)
  const error = ref('')
  const passwordError = ref('')
  const password2Error = ref('')
  const done = ref(false)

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
      await $fetch('/api/auth/password/reset-confirm', {
        method: 'POST',
        body: { token: token.value, password: password.value },
      })
      done.value = true
    } catch (e: any) {
      const code = e?.statusCode || e?.data?.statusCode
      if (code === 429) {
        error.value = 'Слишком много попыток. Попробуйте позже.'
      } else {
        error.value = e?.data?.message || 'Не удалось сбросить пароль. Попробуйте ещё раз.'
      }
    } finally {
      loading.value = false
    }
  }

  return {
    token, password, password2, loading, error,
    passwordError, password2Error, done, submit,
  }
}