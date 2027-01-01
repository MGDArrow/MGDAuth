// app/composables/useTotp.ts

export function useTotp() {
  const { data: profile, refresh: refreshProfile } = useFetch<any>('/api/account/profile')

  const setup = ref<{ secret: string; qr: string; otpauthUrl: string } | null>(null)
  const code = ref('')
  const loading = ref(false)
  const error = ref('')
  const showDisable = ref(false)
  const disableCode = ref('')

  const enabled = computed(() => profile.value?.hasTotp ?? false)

  async function setupTotp() {
    error.value = ''
    loading.value = true
    try {
      setup.value = await $fetch<any>('/api/account/totp/setup', { method: 'POST' })
    } catch (e: any) {
      error.value = e?.data?.message || 'Ошибка инициализации'
    } finally {
      loading.value = false
    }
  }

  async function enableTotp() {
    error.value = ''
    if (!code.value) { error.value = 'Введите код'; return }
    loading.value = true
    try {
      await $fetch('/api/account/totp/enable', { method: 'POST', body: { code: code.value } })
      setup.value = null
      code.value = ''
      await refreshProfile()
    } catch (e: any) {
      error.value = e?.data?.message || 'Неверный код'
    } finally {
      loading.value = false
    }
  }

  async function disableTotp() {
    error.value = ''
    loading.value = true
    try {
      await $fetch('/api/account/totp/disable', { method: 'POST', body: { code: disableCode.value } })
      showDisable.value = false
      disableCode.value = ''
      await refreshProfile()
    } catch (e: any) {
      error.value = e?.data?.message || 'Неверный код'
    } finally {
      loading.value = false
    }
  }

  return {
    setup, code, loading, error, showDisable, disableCode,
    enabled, setupTotp, enableTotp, disableTotp,
  }
}