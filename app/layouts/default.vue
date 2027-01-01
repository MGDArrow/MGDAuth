<script setup lang="ts">
const { user, fetchUser, logout } = useAuth()
await fetchUser()
</script>

<template>
  <div class="layout">
    <header class="layout__header">
      <NuxtLink to="/" class="layout__logo">
        <Logo :size="28" />
        <span>MGD Auth</span>
      </NuxtLink>

      <nav class="layout__nav">
        <template v-if="user">
          <NuxtLink to="/sites">Сайты</NuxtLink>
          <NuxtLink to="/settings/profile">Профиль</NuxtLink>
          <NuxtLink to="/settings/security">Безопасность</NuxtLink>
          <NuxtLink v-if="user.isMainAdmin" to="/download">Скачать</NuxtLink>
          <NuxtLink v-if="user.isMainAdmin" to="/admin">Админ</NuxtLink>
          <button class="layout__logout" @click="logout">Выйти</button>
        </template>
        <template v-else>
          <NuxtLink to="/login">Войти</NuxtLink>
          <NuxtLink to="/register">Регистрация</NuxtLink>
        </template>
      </nav>
    </header>

    <main class="layout__main">
      <slot />
    </main>
  </div>
</template>

<style scoped lang="scss">
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;

  &::before {
    content: '';
    position: fixed;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(1000px 500px at 50% -100px, rgba(0, 220, 130, 0.06), transparent 60%);
    z-index: 0;
  }

  &__header {
    position: sticky;
    top: 0;
    z-index: 100;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-4) var(--space-6);
    border-bottom: 1px solid var(--color-border-default);
    background: rgba(12, 12, 14, 0.85);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }

  &__logo {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-weight: var(--font-weight-semibold);
    font-size: var(--font-size-lg);
    color: var(--color-text-primary);
    letter-spacing: -0.01em;
    transition: color var(--transition-fast);

    &:hover { color: var(--color-primary-500); }
  }

  &__nav {
    display: flex;
    align-items: center;
    gap: var(--space-1);

    a {
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-md);
      color: var(--color-text-secondary);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      transition: color var(--transition-fast), background var(--transition-fast);

      &:hover {
        color: var(--color-text-primary);
        background: var(--color-bg-muted);
      }

      &.router-link-active {
        color: var(--color-text-primary);
        background: var(--color-bg-muted);
      }
    }
  }

  &__logout {
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    transition: color var(--transition-fast), background var(--transition-fast);

    &:hover {
      color: var(--color-error-500);
      background: var(--color-bg-muted);
    }
  }

  &__main {
    flex: 1;
    padding: var(--space-8) var(--space-6);
    max-width: var(--container-lg);
    width: 100%;
    margin: 0 auto;
    position: relative;
    z-index: 1;
  }
}
</style>