// app/composables/useProfileDelete.ts

export function useProfileDelete() {
  const show = ref(false)
  const password = ref('')
  const confirmText = ref('')
  const loading = ref(false)
  const error = ref('')
  const confirmError = ref('')

  async function remove() {
    error.value = ''
    confirmError.value = ''

    if (confirmText.value !== 'DELETE') {
      confirmError.value = 'Введите DELETE для подтверждения'
      return
    }

    loading.value = true
    try {
      await $fetch('/api/account/delete', {
        method: 'POST',
        body: { password: password.value, confirm: confirmText.value },
      })
      await navigateTo('/')
    } catch (e: any) {
      error.value = e?.data?.message || e?.message || 'Не удалось удалить аккаунт'
    } finally {
      loading.value = false
    }
  }

  function reset() {
    password.value = ''
    confirmText.value = ''
    error.value = ''
    confirmError.value = ''
    show.value = false
  }

  return { show, password, confirmText, loading, error, confirmError, remove, reset }
}