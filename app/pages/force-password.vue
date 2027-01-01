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
        <label class="field">
          <span class="field__label">
            Новый пароль
            <span class="field__hint">— минимум 8 символов</span>
          </span>
          <UiInput
            v-model="password"
            type="password"
            name="password"
            autocomplete="new-password"
            placeholder="Минимум 8 символов"
            :error="passwordError"
          />
        </label>
        <label class="field">
          <span class="field__label">
            Повторите пароль
            <span class="field__hint">— чтобы убедиться, что не опечатались</span>
          </span>
          <UiInput
            v-model="password2"
            type="password"
            name="password2"
            autocomplete="new-password"
            placeholder="Введите новый пароль ещё раз"
            :error="password2Error"
          />
        </label>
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

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);

  &__label {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
  }

  &__hint {
    color: var(--color-text-muted);
    font-weight: var(--font-weight-regular);
  }
}
</style>