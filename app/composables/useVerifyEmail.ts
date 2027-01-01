// app/composables/useVerifyEmail.ts

type VerifyState = 'verifying' | 'success' | 'error' | 'idle'

export function useVerifyEmail() {
  const route = useRoute()
  const token = computed(() => String(route.query.token || ''))

  const state = ref<VerifyState>('idle')
  const errorMessage = ref('')
  const redirectIn = ref(3)

  let countdownTimer: ReturnType<typeof setInterval> | null = null

  function startCountdown() {
    redirectIn.value = 3
    countdownTimer = setInterval(() => {
      redirectIn.value--
      if (redirectIn.value <= 0) {
        if (countdownTimer) clearInterval(countdownTimer)
        navigateTo('/')
      }
    }, 1000)
  }

  onMounted(async () => {
    if (!token.value) {
      state.value = 'error'
      errorMessage.value = 'Ссылка недействительна — отсутствует токен подтверждения.'
      return
    }

    state.value = 'verifying'
    try {
      await $fetch('/api/auth/email/verify', {
        method: 'POST',
        body: { token: token.value },
      })
      state.value = 'success'
      startCountdown()
    } catch (e: any) {
      state.value = 'error'
      errorMessage.value =
        e?.data?.message ||
        'Не удалось подтвердить email. Возможно, ссылка истекла или уже была использована.'
    }
  })

  onBeforeUnmount(() => {
    if (countdownTimer) clearInterval(countdownTimer)
  })

  function resend() {
    navigateTo('/settings/profile')
  }

  return { state, errorMessage, redirectIn, resend }
}