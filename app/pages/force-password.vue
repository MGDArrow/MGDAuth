<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const {
  password, password2, error, passwordError, password2Error,
  loading, submit,
} = useForcePassword()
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
        <UiInput v-model="password" type="password" placeholder="Новый пароль" :error="passwordError" />
        <UiInput v-model="password2" type="password" placeholder="Повторите пароль" :error="password2Error" />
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