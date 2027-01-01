<script setup lang="ts">
const route = useRoute()
const token = computed(() => String(route.query.token || ''))

const password = ref('')
const password2 = ref('')
const loading = ref(false)
const error = ref('')
const passwordError = ref('')
const password2Error = ref('')
const done = ref(false)

function validate(): boolean {
  passwordError.value = ''
  password2Error.value = ''

  let ok = true

  if (!password.value) {
  passwordError.value = 'Введите пароль'
  ok = false
} else {
  const err = validatePassword(password.value)
  if (err) {
    passwordError.value = err
    ok = false
  }
}

  if (password.value !== password2.value) {
    password2Error.value = 'Пароли не совпадают'
    ok = false
  }

  return ok
}

async function submit() {
  error.value = ''
  if (!validate()) return

  loading.value = true
  try {
    await $fetch('/api/auth/password/reset-confirm', {
      method: 'POST',
      body: { token: token.value, password: password.value },
    })
    done.value = true
  } catch (e: any) {
    const code = e?.statusCode || e?.data?.statusCode
    if (code === 429) {
      error.value = 'Слишком много попыток. Попробуйте позже.'
    } else {
      error.value = e?.data?.message || 'Не удалось сбросить пароль. Попробуйте ещё раз.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="reset">
    <h1>Новый пароль</h1>

    <template v-if="done">
      <p class="reset__done">Пароль изменён. Все старые сессии закрыты.</p>
      <NuxtLink to="/login">Войти →</NuxtLink>
    </template>

    <template v-else-if="!token">
      <p class="reset__error">Ссылка недействительна.</p>
      <NuxtLink to="/forgot-password">Запросить новый сброс</NuxtLink>
    </template>

    <form v-else class="reset__form" @submit.prevent="submit" novalidate>
      <UiInput
        v-model="password"
        type="password"
        placeholder="Новый пароль"
        :error="passwordError"
      />
      <UiInput
        v-model="password2"
        type="password"
        placeholder="Повторите пароль"
        :error="password2Error"
      />

      <p v-if="error" class="reset__error">{{ error }}</p>

      <UiButton type="submit" :loading="loading" block>Сменить пароль</UiButton>
    </form>
  </div>
</template>

<style scoped lang="scss">
.reset {
  max-width: 400px;
  margin: var(--space-8) auto;

  h1 { text-align: center; margin-bottom: var(--space-4); }

  &__form { display: flex; flex-direction: column; gap: var(--space-3); }

  &__error {
    padding: var(--space-2) var(--space-3);
    background: rgba(239, 68, 68, 0.1);
    border-radius: var(--radius-md);
    color: var(--color-error-500);
    font-size: var(--font-size-sm);
  }

  &__done {
    padding: var(--space-4);
    background: var(--color-primary-100);
    border-radius: var(--radius-md);
    text-align: center;
    margin-bottom: var(--space-4);
  }
}
</style>