// app/composables/useProfileUpdate.ts
// ВАЖНО: composable async, потому что мы await-им useFetch —
// иначе поля формы (name/email/phone) захватываются из null
// до завершения запроса. На client nav это даёт пустые поля.

interface Profile {
  id: string
  email: string | null
  name: string | null
  phone: string | null
  emailVerified: boolean
  isMainAdmin: boolean
  createdAt: string
  hasPassword: boolean
}

export async function useProfileUpdate() {
  const { fetchUser } = useAuth()

  const { data: profile, refresh } = await useFetch<Profile>('/api/account/profile')

  const name = ref(profile.value?.name || '')
  const email = ref(profile.value?.email || '')
  const phone = ref(profile.value?.phone || '')
  const currentPasswordForEmail = ref('')

  const loading = ref(false)
  const msg = ref('')
  const error = ref('')
  const phoneError = ref('')
  const emailError = ref('')
  const emailPasswordError = ref('')

  const emailChanged = computed(
    () => (email.value || '').trim().toLowerCase() !== (profile.value?.email || '').toLowerCase(),
  )

  watch(emailChanged, (changed) => {
    if (!changed) {
      currentPasswordForEmail.value = ''
      emailPasswordError.value = ''
    }
  })

  async function save() {
    error.value = ''
    msg.value = ''
    phoneError.value = ''
    emailError.value = ''
    emailPasswordError.value = ''

    const trimmedEmail = email.value.trim()
    const trimmedPhone = phone.value.trim()

    emailError.value = validateEmail(trimmedEmail) || ''
    phoneError.value = validatePhone(trimmedPhone) || ''

    if (emailChanged.value && !currentPasswordForEmail.value) {
      emailPasswordError.value = 'Введите текущий пароль для смены email'
    }

    if (emailError.value || phoneError.value || emailPasswordError.value) return

    loading.value = true
    try {
      await $fetch('/api/account/profile', {
        method: 'PATCH',
        body: {
          name: name.value,
          email: trimmedEmail,
          phone: trimmedPhone,
          currentPassword: emailChanged.value ? currentPasswordForEmail.value : undefined,
        },
      })
      msg.value = 'Профиль обновлён'
      currentPasswordForEmail.value = ''
      await refresh()
      await fetchUser()
    } catch (e: any) {
      const code = e?.statusCode || e?.data?.statusCode
      const m = e?.data?.message || e?.message || ''

      if (code === 401 && m.toLowerCase().includes('парол')) {
        emailPasswordError.value = 'Неверный пароль'
      } else if (code === 400 && m.toLowerCase().includes('email')) {
        emailError.value = m
      } else {
        error.value = m || 'Ошибка сохранения'
      }
    } finally {
      loading.value = false
    }
  }

  return {
    profile, refresh,
    name, email, phone, currentPasswordForEmail,
    loading, msg, error, phoneError, emailError, emailPasswordError,
    emailChanged, save,
  }
}