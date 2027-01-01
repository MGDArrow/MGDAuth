<script setup lang="ts">
const {
  token, password, password2, loading, error,
  passwordError, password2Error, done, submit,
} = useResetPassword()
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
      <UiInput v-model="password" type="password" placeholder="Новый пароль" :error="passwordError" />
      <UiInput v-model="password2" type="password" placeholder="Повторите пароль" :error="password2Error" />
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