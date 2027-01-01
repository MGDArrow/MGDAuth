<script setup lang="ts">
const { user, fetchUser, logout } = useAuth()
await fetchUser()

const mobileOpen = ref(false)
const route = useRoute()

watch(() => route.fullPath, () => { mobileOpen.value = false })
</script>

<template>
  <div class="layout">
    <header class="layout__header">
      <NuxtLink to="/" class="layout__logo" @click="mobileOpen = false">
        <Logo :size="28" />
        <span>MGD Auth</span>
      </NuxtLink>

      <button
        class="layout__burger"
        type="button"
        :aria-expanded="mobileOpen"
        aria-label="Открыть меню"
        @click="mobileOpen = !mobileOpen"
      >
        <span class="layout__burger-line" />
        <span class="layout__burger-line" />
        <span class="layout__burger-line" />
      </button>

      <nav
        class="layout__nav"
        :class="{ 'layout__nav--open': mobileOpen }"
        @click="mobileOpen = false"
      >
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
    gap: var(--space-4);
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
    flex-shrink: 0;

    &:hover { color: var(--color-primary-500); }
  }

  /* ── Бургер (только на мобильных) ─────────────────────── */
  &__burger {
    display: none;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
    width: 36px;
    height: 36px;
    padding: 6px;
    background: transparent;
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-md);
    cursor: pointer;
  }

  &__burger-line {
    display: block;
    width: 100%;
    height: 2px;
    background: var(--color-text-primary);
    border-radius: 2px;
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
      white-space: nowrap;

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
    white-space: nowrap;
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

  /* ── Адаптив ──────────────────────────────────────────── */
  @media (max-width: 767px) {
    &__header {
      padding: var(--space-3) var(--space-4);
    }

    &__burger {
      display: flex;
    }

    &__nav {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      flex-direction: column;
      align-items: stretch;
      gap: 0;
      padding: var(--space-2);
      background: rgba(12, 12, 14, 0.98);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--color-border-default);
      box-shadow: var(--shadow-md);
      /* Скрыт по умолчанию */
      display: none;

      &--open {
        display: flex;
      }

      a,
      button {
        width: 100%;
        text-align: left;
        padding: var(--space-3) var(--space-4);
        border-radius: var(--radius-md);
      }
    }

    &__main {
      padding: var(--space-4);
    }
  }
}
</style>