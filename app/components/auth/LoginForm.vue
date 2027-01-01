<script setup lang="ts">
const route = useRoute()
const { login, fetchUser } = useAuth()

const email = ref('')
const password = ref('')
const error = ref('')
const emailError = ref('')
const passwordError = ref('')
const loading = ref(false)

const returnTo = computed(() => {
  const v = route.query.return_to
  if (typeof v === 'string' && v.startsWith('/')) return v
  return '/'
})

onMounted(() => {
  // Показываем ошибки, проброшенные через ?error= (например, из OAuth)
  const err = route.query.error
  if (typeof err === 'string') {
    const map: Record<string, string> = {
      oauth_failed: 'Не удалось войти через внешний сервис',
      account_disabled: 'Аккаунт отключён. Обратитесь к администратору.',
    }
    error.value = map[err] || 'Ошибка входа. Попробуйте ещё раз.'
  }
})

function validate(): boolean {
  emailError.value = ''
  passwordError.value = ''

  let ok = true

  if (!email.value.trim()) {
    emailError.value = 'Введите email'
    ok = false
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    emailError.value = 'Некорректный email'
    ok = false
  }

  if (!password.value) {
    passwordError.value = 'Введите пароль'
    ok = false
  }

  return ok
}

async function onSubmit() {
  error.value = ''
  if (!validate()) return

  loading.value = true
  try {
    const res = await login(email.value.trim(), password.value)
    const target = returnTo.value

    if (res.mustChangePassword) {
      await navigateTo(`/force-password?return_to=${encodeURIComponent(target)}`)
      return
    }

    if (res.mfaSetupRequired) {
      await navigateTo(
        `/settings/security?mfaRequired=1&return_to=${encodeURIComponent(target)}`,
      )
      return
    }

    if (res.mfaRequired) {
      await navigateTo(`/login/mfa?return_to=${encodeURIComponent(target)}`)
      return
    }

    await navigateTo(target)
  } catch (e: any) {
    error.value = e?.message || 'Ошибка входа'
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
  <div class="login-form">
    <h1 class="login-form__title">Вход</h1>
    <p class="login-form__subtitle">Войдите, чтобы продолжить</p>

    <form class="login-form__body" @submit.prevent="onSubmit" novalidate>
      <UiInput
        v-model="email"
        type="email"
        placeholder="Email"
        :error="emailError"
      />
      <UiInput
        v-model="password"
        type="password"
        placeholder="Пароль"
        :error="passwordError"
      />

      <p v-if="error" class="login-form__error">{{ error }}</p>

      <UiButton type="submit" :loading="loading" block>Войти</UiButton>
    </form>

    <p class="login-form__forgot">
      <NuxtLink to="/forgot-password">Забыли пароль?</NuxtLink>
    </p>

    <div class="login-form__divider">или</div>

    <UiButton variant="secondary" block :loading="loading" @click="loginWithPasskey">
      Войти по passkey
    </UiButton>

    <p class="login-form__link">
      Нет аккаунта?
      <NuxtLink
        :to="{
          path: '/register',
          query: returnTo !== '/' ? { return_to: returnTo } : {},
        }"
      >
        Зарегистрироваться
      </NuxtLink>
    </p>
  </div>
</template>

<style scoped lang="scss">
.login-form {
  width: 100%;
  max-width: 400px;
  padding: var(--space-8);
  background: linear-gradient(180deg, var(--color-bg-subtle), var(--color-bg-base));
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);

  &__title {
    text-align: center;
    margin-bottom: var(--space-1);
  }

  &__subtitle {
    text-align: center;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-6);
  }

  &__body {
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
    line-height: var(--font-line-normal);
  }

  &__forgot {
    text-align: right;
    margin-top: var(--space-2);
    font-size: var(--font-size-sm);

    a {
      color: var(--color-text-secondary);
      transition: color var(--transition-fast);

      &:hover { color: var(--color-primary-500); }
    }
  }

  &__divider {
    text-align: center;
    margin: var(--space-4) 0;
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  &__link {
    text-align: center;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-top: var(--space-6);

    a {
      color: var(--color-primary-500);
      &:hover { color: var(--color-primary-700); }
    }
  }
}
</style>