// app/composables/useRegisterForm.ts

export function useRegisterForm() {
  const route = useRoute()
  const { fetchUser } = useAuth()

  const returnTo = computed(() => {
    const v = route.query.return_to
    if (typeof v === 'string' && v.startsWith('/')) return v
    return '/'
  })

  const name = ref('')
  const email = ref('')
  const phone = ref('')
  const password = ref('')
  const password2 = ref('')

  const error = ref('')
  const emailError = ref('')
  const phoneError = ref('')
  const passwordError = ref('')
  const password2Error = ref('')
  const loading = ref(false)

  function validate(): boolean {
    emailError.value = validateEmail(email.value) || ''
    phoneError.value = validatePhone(phone.value) || ''
    passwordError.value = validatePassword(password.value) || ''
    password2Error.value = validatePasswordMatch(password.value, password2.value) || ''
    return !emailError.value && !phoneError.value && !passwordError.value && !password2Error.value
  }

  async function onSubmit() {
    error.value = ''
    if (!validate()) return

    loading.value = true
    try {
      await $fetch('/api/auth/register', {
        method: 'POST',
        body: {
          email: email.value.trim(),
          name: name.value.trim(),
          phone: phone.value.trim(),
          password: password.value,
        },
      })
      await fetchUser()
      await navigateTo(returnTo.value)
    } catch (e: any) {
      const code = e?.statusCode || e?.data?.statusCode
      const msg = e?.data?.message || e?.message || ''

      if (code === 400 && msg.toLowerCase().includes('email')) {
        emailError.value = 'Этот email уже зарегистрирован'
      } else if (code === 400) {
        error.value = msg || 'Некорректные данные'
      } else if (code === 403) {
        error.value = 'Регистрация отключена администратором'
      } else if (code === 429) {
        error.value = 'Слишком много попыток регистрации. Попробуйте позже.'
      } else {
        error.value = msg || 'Не удалось зарегистрироваться. Попробуйте ещё раз.'
      }
    } finally {
      loading.value = false
    }
  }

  return {
    name, email, phone, password, password2,
    error, emailError, phoneError, passwordError, password2Error,
    loading, returnTo, onSubmit,
  }
}