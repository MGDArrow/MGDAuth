// app/composables/useRecoveryCodes.ts

export function useRecoveryCodes() {
  const codes = ref<string[] | null>(null)
  const showForm = ref(false)
  const code = ref('')
  const loading = ref(false)
  const error = ref('')

  async function generate() {
    error.value = ''
    if (!code.value) { error.value = 'Введите текущий TOTP-код'; return }
    loading.value = true
    try {
      const res = await $fetch<{ codes: string[] }>('/api/account/totp/recovery-codes', {
        method: 'POST',
        body: { code: code.value },
      })
      codes.value = res.codes
      showForm.value = false
      code.value = ''
    } catch (e: any) {
      error.value = e?.data?.message || 'Неверный код'
    } finally {
      loading.value = false
    }
  }

  return {
    codes, showForm, code, loading, error, generate,
  }
}