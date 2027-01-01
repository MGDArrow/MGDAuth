<script setup lang="ts">
const {
  email, password, error, emailError, passwordError,
  loading, returnTo, onSubmit, loginWithPasskey,
} = useLoginForm()
</script>

<template>
  <div class="login-form">
    <h1 class="login-form__title">Вход</h1>
    <p class="login-form__subtitle">Войдите, чтобы продолжить</p>

    <form
      class="login-form__body"
      @submit.prevent="onSubmit"
      novalidate
      method="post"
      action="/api/auth/login"
    >
      <UiInput
        v-model="email"
        type="email"
        name="email"
        autocomplete="username"
        placeholder="Email"
        aria-label="Email"
        :error="emailError"
      />
      <UiInput
        v-model="password"
        type="password"
        name="password"
        autocomplete="current-password"
        placeholder="Пароль"
        aria-label="Пароль"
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
        :to="{ path: '/register', query: returnTo !== '/' ? { return_to: returnTo } : {} }"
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