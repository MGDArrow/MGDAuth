// app/composables/useMfaForm.ts

export function useMfaForm() {
  const route = useRoute()
  const { user, fetchUser, getMfaStatus, verifyMfa } = useAuth()

  const code = ref('')
  const error = ref('')
  const codeError = ref('')
  const loading = ref(false)
  const status = ref<MfaStatus>({ pending: false })
  const checking = ref(true)

  const returnTo = computed(() => {
    const v = route.query.return_to
    if (typeof v === 'string' && v.startsWith('/')) return v
    return '/'
  })

  onMounted(async () => {
    if (!user.value) await fetchUser()
    if (user.value) {
      await navigateTo(returnTo.value)
      return
    }

    status.value = await getMfaStatus()
    checking.value = false

    if (!status.value.pending) {
      await navigateTo(`/login?return_to=${encodeURIComponent(returnTo.value)}`)
    }
  })

  function validate(): boolean {
    codeError.value = ''
    const trimmed = code.value.trim()
    if (!trimmed) {
      codeError.value = 'Введите код из приложения-аутентификатора'
      return false
    }

    const isTotp = /^\d{6}$/.test(trimmed)
    const isRecovery = /^[a-fA-F0-9]{4}-?[a-fA-F0-9]{4}$/.test(trimmed)
    if (!isTotp && !isRecovery) {
      codeError.value = 'Код — 6 цифр или резервный код вида XXXX-XXXX'
      return false
    }
    return true
  }

  async function onSubmit() {
    error.value = ''
    if (!validate()) return

    loading.value = true
    try {
      await verifyMfa(code.value.trim())
      await navigateTo(returnTo.value)
    } catch (e: any) {
      error.value = e?.message || 'Не удалось подтвердить код'
      code.value = ''
      codeError.value = ''
    } finally {
      loading.value = false
    }
  }

  async function loginWithPasskey() {
    error.value = ''
    loading.value = true
    try {
      const { startAuthentication } = await import('@simplewebauthn/browser')
      const options = await $fetch<any>('/api/webauthn/authentication/options', { method: 'POST' })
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
    code, error, codeError, loading, status, checking,
    returnTo, onSubmit, loginWithPasskey,
  }
}