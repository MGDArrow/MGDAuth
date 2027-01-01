<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const { user, fetchUser } = useAuth()

const returnTo = computed(() => {
  const v = route.query.return_to
  if (typeof v === 'string' && v.startsWith('/')) return v
  return '/'
})

onMounted(async () => {
  if (!user.value) await fetchUser()
  if (user.value && !user.value.mustChangePassword) {
    await navigateTo(returnTo.value)
  }
})

const password = ref('')
const password2 = ref('')
const error = ref('')
const passwordError = ref('')
const password2Error = ref('')
const loading = ref(false)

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
    await $fetch('/api/account/password/force-change', {
      method: 'POST',
      body: { password: password.value },
    })
    await fetchUser()
    await navigateTo(returnTo.value)
  } catch (e: any) {
    error.value = e?.data?.message || e?.message || 'Не удалось сменить пароль'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="force">
    <div class="force__card">
      <h1>Смена пароля</h1>
      <p class="force__lead">
        Для продолжения работы необходимо сменить пароль, установленный
        администратором при первой инициализации.
      </p>

      <form class="force__form" @submit.prevent="submit" novalidate>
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

        <p v-if="error" class="force__error">{{ error }}</p>

        <UiButton type="submit" :loading="loading" block>Сменить пароль</UiButton>
      </form>
    </div>
  </div>
</template>

<style scoped lang="scss">
.force {
  max-width: 400px;
  margin: var(--space-8) auto;

  &__card {
    padding: var(--space-8);
    background: var(--color-bg-subtle);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
  }

  h1 { margin-bottom: var(--space-2); }

  &__lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin: var(--space-2) 0 var(--space-6);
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
}
</style>