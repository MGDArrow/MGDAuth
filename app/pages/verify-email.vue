<script setup lang="ts">
const route = useRoute()
const token = computed(() => String(route.query.token || ''))

type VerifyState = 'verifying' | 'success' | 'error' | 'idle'

const state = ref<VerifyState>('idle')
const errorMessage = ref('')
const redirectIn = ref(3)

let countdownTimer: ReturnType<typeof setInterval> | null = null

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

function resendVerification() {
  navigateTo('/settings/profile')
}
</script>

<template>
  <div class="verify">
    <div class="verify__card">
      <!-- Verifying -->
      <template v-if="state === 'verifying' || state === 'idle'">
        <div class="verify__spinner" />
        <h1 class="verify__title">Подтверждаем email…</h1>
        <p class="verify__lead">Это займёт пару секунд.</p>
      </template>

      <!-- Success -->
      <template v-else-if="state === 'success'">
        <div class="verify__icon verify__icon--ok">✓</div>
        <h1 class="verify__title">Email подтверждён</h1>
        <p class="verify__lead">
          Спасибо! Ваш адрес электронной почты успешно подтверждён.
        </p>
        <p class="verify__hint">
          Перенаправляем на главную через {{ redirectIn }} с…
        </p>
        <UiButton @click="navigateTo('/')">На главную</UiButton>
      </template>

      <!-- Error -->
      <template v-else>
        <div class="verify__icon verify__icon--error">!</div>
        <h1 class="verify__title">Не удалось подтвердить</h1>
        <p class="verify__lead">{{ errorMessage }}</p>

        <div class="verify__actions">
          <UiButton @click="navigateTo('/login')">Ко входу</UiButton>
          <UiButton variant="ghost" @click="resendVerification">
            Запросить новое письмо
          </UiButton>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped lang="scss">
.verify {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-8) 0;

  &__card {
    width: 100%;
    max-width: 440px;
    padding: var(--space-8);
    text-align: center;
    background: var(--color-bg-subtle);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
  }

  &__spinner {
    width: 48px;
    height: 48px;
    margin: 0 auto var(--space-4);
    border: 3px solid var(--color-border-default);
    border-top-color: var(--color-primary-500);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  &__icon {
    width: 56px;
    height: 56px;
    margin: 0 auto var(--space-4);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28px;
    font-weight: var(--font-weight-semibold);
    border-radius: 50%;

    &--ok {
      background: var(--color-primary-100);
      color: var(--color-primary-500);
    }
    &--error {
      background: rgba(239, 68, 68, 0.12);
      color: var(--color-error-500);
    }
  }

  &__title {
    font-size: var(--font-size-xl);
    margin-bottom: var(--space-2);
  }

  &__lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-4);
    line-height: var(--font-line-normal);
  }

  &__hint {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    margin-bottom: var(--space-4);
  }

  &__actions {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin-top: var(--space-4);
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>