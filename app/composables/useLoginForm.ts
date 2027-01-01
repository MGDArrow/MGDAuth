// app/composables/useLoginForm.ts

export function useLoginForm() {
  const route = useRoute()
  const { login, fetchUser } = useAuth()

  const email = ref('')
  const password = ref('')
  const error = ref('')
  const emailError = ref('')
  const passwordError = ref('')
  const loading = ref(false)

  const returnTo = computed(() => {
    const v = route.query.return_to
    if (typeof v === 'string' && v.startsWith('/')) return v
    return '/'
  })

  onMounted(() => {
    const err = route.query.error
    if (typeof err === 'string') {
      const map: Record<string, string> = {
        oauth_failed: 'Не удалось войти через внешний сервис',
        account_disabled: 'Аккаунт отключён. Обратитесь к администратору.',
      }
      error.value = map[err] || 'Ошибка входа. Попробуйте ещё раз.'
    }
  })

  function validate(): boolean {
    emailError.value = validateEmail(email.value) || ''
    passwordError.value = password.value ? '' : 'Введите пароль'
    return !emailError.value && !passwordError.value
  }

  async function onSubmit() {
    error.value = ''
    if (!validate()) return

    loading.value = true
    try {
      const res = await login(email.value.trim(), password.value)
      const target = returnTo.value

      if (res.mustChangePassword) {
        await navigateTo(`/force-password?return_to=${encodeURIComponent(target)}`)
        return
      }
      if (res.mfaSetupRequired) {
        await navigateTo(
          `/settings/security?mfaRequired=1&return_to=${encodeURIComponent(target)}`,
        )
        return
      }
      if (res.mfaRequired) {
        await navigateTo(`/login/mfa?return_to=${encodeURIComponent(target)}`)
        return
      }
      await navigateTo(target)
    } catch (e: any) {
      error.value = e?.message || 'Ошибка входа'
    } finally {
      loading.value = false
    }
  }

  async function loginWithPasskey() {
    error.value = ''
    loading.value = true
    try {
      const { startAuthentication } = await import('@simplewebauthn/browser')
      const options = await $fetch<any>('/api/webauthn/authentication/options', {
        method: 'POST',
      })
      const response = await startAuthentication(options)
      await $fetch('/api/webauthn/authentication/verify', {
        method: 'POST',
        body: { response },
      })
      await fetchUser()
      await navigateTo(returnTo.value)
    } catch (e: any) {
      error.value = e?.message || 'Не удалось войти по passkey'
    } finally {
      loading.value = false
    }
  }

  return {
    email, password, error, emailError, passwordError,
    loading, returnTo, onSubmit, loginWithPasskey,
  }
}