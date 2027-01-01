<script setup lang="ts">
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
  // Если уже залогинен — незачем подтверждать
  if (!user.value) await fetchUser()
  if (user.value) {
    await navigateTo(returnTo.value)
    return
  }

  // Проверяем, есть ли активная MFA-сессия. Если нет — возвращаем на /login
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
  // TOTP: 6 цифр. Recovery-код: 8 hex-символов (с дефисом или без)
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
    const options = await $fetch<any>('/api/webauthn/authentication/options', {
      method: 'POST',
    })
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
</script>

<template>
  <div class="mfa">
    <div v-if="checking" class="mfa__card">
      <p class="mfa__hint">Проверяем сессию…</p>
    </div>

    <div v-else class="mfa__card">
      <h1 class="mfa__title">Подтверждение входа</h1>
      <p v-if="status.user?.email" class="mfa__subtitle">
        Аккаунт: <strong>{{ status.user.email }}</strong>
      </p>

      <p class="mfa__lead">
        Введите 6-значный код из приложения-аутентификатора или резервный код.
      </p>

      <form class="mfa__form" @submit.prevent="onSubmit" novalidate>
        <UiInput
          v-model="code"
          placeholder="000000 или XXXX-XXXX"
          :error="codeError"
        />

        <p v-if="error" class="mfa__error">{{ error }}</p>

        <UiButton type="submit" :loading="loading" block>Подтвердить</UiButton>
      </form>

      <template v-if="status.methods?.passkey">
        <div class="mfa__divider">или</div>
        <UiButton variant="secondary" block :loading="loading" @click="loginWithPasskey">
          Войти по passkey
        </UiButton>
      </template>

      <p class="mfa__link">
        <NuxtLink
          :to="{
            path: '/login',
            query: route.query.return_to
              ? { return_to: String(route.query.return_to) }
              : {},
          }"
        >
          ← Вернуться ко входу
        </NuxtLink>
      </p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.mfa {
  display: flex;
  justify-content: center;
  padding: var(--space-8) 0;

  &__card {
    width: 100%;
    max-width: 400px;
    padding: var(--space-8);
    background: linear-gradient(180deg, var(--color-bg-subtle), var(--color-bg-base));
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
  }

  &__title {
    text-align: center;
    margin-bottom: var(--space-1);
  }

  &__subtitle {
    text-align: center;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-4);

    strong { color: var(--color-text-primary); }
  }

  &__lead {
    text-align: center;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-6);
    line-height: var(--font-line-normal);
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  &__error {
    padding: var(--space-2) var(--space-3);
    background: rgba(239, 68, 68, 0.1);
    border-radius: var(--radius-md);
    color: var(--color-error-500);
    font-size: var(--font-size-sm);
  }

  &__divider {
    text-align: center;
    margin: var(--space-4) 0;
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  &__link {
    text-align: center;
    margin-top: var(--space-6);
    font-size: var(--font-size-sm);

    a {
      color: var(--color-text-secondary);
      transition: color var(--transition-fast);

      &:hover { color: var(--color-primary-500); }
    }
  }

  &__hint {
    text-align: center;
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
}
</style>