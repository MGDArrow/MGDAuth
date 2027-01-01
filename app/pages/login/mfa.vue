<script setup lang="ts">
const route = useRoute()
const {
  code, error, codeError, loading, status, checking,
  returnTo, onSubmit, loginWithPasskey,
} = useMfaForm()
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
        <UiInput v-model="code" placeholder="000000 или XXXX-XXXX" :error="codeError" />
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
        <NuxtLink :to="{ path: '/login', query: route.query.return_to ? { return_to: String(route.query.return_to) } : {} }">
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