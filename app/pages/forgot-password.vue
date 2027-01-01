<script setup lang="ts">
const email = ref('')
const emailError = ref('')
const loading = ref(false)
const sent = ref(false)
const error = ref('')

async function submit() {
  error.value = ''
  emailError.value = ''

  const trimmed = email.value.trim()
  if (!trimmed) {
    emailError.value = 'Введите email'
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    emailError.value = 'Некорректный email'
    return
  }

  loading.value = true
  try {
    await $fetch('/api/auth/password/reset-request', {
      method: 'POST',
      body: { email: trimmed },
    })
    sent.value = true
  } catch (e: any) {
    const code = e?.statusCode || e?.data?.statusCode
    if (code === 429) {
      error.value = 'Слишком много попыток. Попробуйте позже.'
    } else {
      error.value = e?.data?.message || 'Не удалось отправить письмо. Попробуйте позже.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="forgot">
    <h1>Восстановление пароля</h1>

    <template v-if="!sent">
      <p class="forgot__lead">
        Введите email, указанный при регистрации — мы отправим ссылку для сброса пароля.
      </p>
      <form class="forgot__form" @submit.prevent="submit" novalidate>
        <UiInput
          v-model="email"
          type="email"
          placeholder="Email"
          :error="emailError"
        />
        <p v-if="error" class="forgot__error">{{ error }}</p>
        <UiButton type="submit" :loading="loading" block>Отправить</UiButton>
      </form>
    </template>

    <div v-else class="forgot__sent">
      <p>Если такой email зарегистрирован — письмо отправлено. Проверьте почту.</p>
      <NuxtLink to="/login">Вернуться ко входу</NuxtLink>
    </div>

    <p v-if="!sent" class="forgot__link">
      <NuxtLink to="/login">← Ко входу</NuxtLink>
    </p>
  </div>
</template>

<style scoped lang="scss">
.forgot {
  max-width: 400px;
  margin: var(--space-8) auto;

  h1 { text-align: center; margin-bottom: var(--space-4); }

  &__lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-4);
  }

  &__form { display: flex; flex-direction: column; gap: var(--space-3); }

  &__error {
    padding: var(--space-2) var(--space-3);
    background: rgba(239, 68, 68, 0.1);
    border-radius: var(--radius-md);
    color: var(--color-error-500);
    font-size: var(--font-size-sm);
  }

  &__link { text-align: center; margin-top: var(--space-4); font-size: var(--font-size-sm); }

  &__sent {
    padding: var(--space-4);
    background: var(--color-primary-100);
    border-radius: var(--radius-md);
    text-align: center;

    p { margin-bottom: var(--space-3); color: var(--color-text-primary); }
    a { color: var(--color-primary-500); }
  }
}
</style>