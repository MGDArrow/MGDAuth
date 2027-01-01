// app/composables/useProfilePassword.ts

export function useProfilePassword() {
  const currentPassword = ref('')
  const newPassword = ref('')
  const newPassword2 = ref('')
  const loading = ref(false)
  const msg = ref('')
  const error = ref('')
  const currentPasswordError = ref('')
  const newPasswordError = ref('')
  const newPassword2Error = ref('')

  async function change() {
    error.value = ''
    msg.value = ''
    currentPasswordError.value = ''
    newPasswordError.value = ''
    newPassword2Error.value = ''

    currentPasswordError.value = currentPassword.value ? '' : 'Введите текущий пароль'
    newPasswordError.value = validatePassword(newPassword.value) || ''
    newPassword2Error.value = validatePasswordMatch(newPassword.value, newPassword2.value) || ''

    if (currentPasswordError.value || newPasswordError.value || newPassword2Error.value) return

    loading.value = true
    try {
      await $fetch('/api/account/password', {
        method: 'PATCH',
        body: { currentPassword: currentPassword.value, newPassword: newPassword.value },
      })
      msg.value = 'Пароль изменён. Остальные сессии закрыты.'
      currentPassword.value = ''
      newPassword.value = ''
      newPassword2.value = ''
    } catch (e: any) {
      const code = e?.statusCode || e?.data?.statusCode
      const m = e?.data?.message || e?.message || ''

      if (code === 401) {
        currentPasswordError.value = 'Неверный текущий пароль'
      } else {
        error.value = m || 'Не удалось изменить пароль'
      }
    } finally {
      loading.value = false
    }
  }

  return {
    currentPassword, newPassword, newPassword2,
    loading, msg, error,
    currentPasswordError, newPasswordError, newPassword2Error,
    change,
  }
}