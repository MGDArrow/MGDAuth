<script setup lang="ts">
definePageMeta({ middleware: 'guest' })

const {
  name, email, phone, password, password2,
  error, emailError, phoneError, passwordError, password2Error,
  loading, returnTo, onSubmit,
} = useRegisterForm()

const route = useRoute()
</script>

<template>
  <div class="register">
    <div class="register__card">
      <h1>Регистрация</h1>
      <p class="register__note">
        После регистрации попросите администратора выдать вам роли на сайтах.
      </p>

      <form
        class="register__form"
        @submit.prevent="onSubmit"
        novalidate
        method="post"
        action="/api/auth/register"
      >
        <UiInput
          v-model="name"
          name="name"
          autocomplete="name"
          placeholder="Имя"
          aria-label="Имя"
        />
        <UiInput
          v-model="email"
          type="email"
          name="email"
          autocomplete="email"
          placeholder="Email"
          aria-label="Email"
          :error="emailError"
        />
        <UiInput
          v-model="phone"
          type="tel"
          name="phone"
          autocomplete="tel"
          placeholder="Телефон (необязательно)"
          aria-label="Телефон"
          :error="phoneError"
        />
        <UiInput
          v-model="password"
          type="password"
          name="password"
          autocomplete="new-password"
          placeholder="Пароль (минимум 8 символов)"
          aria-label="Пароль"
          :error="passwordError"
        />
        <UiInput
          v-model="password2"
          type="password"
          name="password2"
          autocomplete="new-password"
          placeholder="Повторите пароль"
          aria-label="Повторите пароль"
          :error="password2Error"
        />

        <p v-if="error" class="register__error">{{ error }}</p>

        <UiButton type="submit" :loading="loading" block>Зарегистрироваться</UiButton>
      </form>

      <p class="register__link">
        Уже есть аккаунт?
        <NuxtLink :to="{ path: '/login', query: route.query.return_to ? { return_to: String(route.query.return_to) } : {} }">
          Войти
        </NuxtLink>
      </p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.register {
  display: flex;
  justify-content: center;
  padding: var(--space-8) 0;

  &__card {
    width: 100%;
    max-width: 420px;
    padding: var(--space-8);
    background: linear-gradient(180deg, var(--color-bg-subtle), var(--color-bg-base));
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
  }

  h1 {
    text-align: center;
    margin-bottom: var(--space-2);
  }

  &__note {
    text-align: center;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-6);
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
    line-height: var(--font-line-normal);
  }

  &__link {
    text-align: center;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-top: var(--space-4);

    a {
      color: var(--color-primary-500);
      &:hover { color: var(--color-primary-700); }
    }
  }
}
</style>