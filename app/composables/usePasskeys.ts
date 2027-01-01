// app/composables/usePasskeys.ts

export function usePasskeys() {
  const { data: passkeys, refresh } = useFetch<any[]>('/api/account/passkeys')

  const name = ref('')
  const loading = ref(false)
  const error = ref('')

  async function add() {
    error.value = ''
    loading.value = true
    try {
      const { startRegistration } = await import('@simplewebauthn/browser')
      const options = await $fetch<any>('/api/account/passkeys/register-options', { method: 'POST' })
      const response = await startRegistration(options)
      await $fetch('/api/account/passkeys/register-verify', {
        method: 'POST',
        body: { response, name: name.value || 'Passkey' },
      })
      name.value = ''
      await refresh()
    } catch (e: any) {
      error.value = e?.message || 'Не удалось добавить passkey'
    } finally {
      loading.value = false
    }
  }

  async function remove(id: string) {
    if (!confirm('Удалить passkey?')) return
    await $fetch(`/api/account/passkeys/${id}`, { method: 'DELETE' })
    await refresh()
  }

  return { passkeys, refresh, name, loading, error, add, remove }
}