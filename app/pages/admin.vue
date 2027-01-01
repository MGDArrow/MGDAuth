<script setup lang="ts">
definePageMeta({ middleware: 'admin' })

const route = useRoute()

function isActive(path: string, exact = false) {
  if (exact) return route.path === path
  return route.path === path || route.path.startsWith(path + '/')
}

// 🆕: когда пользователь на /settings/security, admin-меню должно это подсвечивать
const isOnSecuritySettings = computed(() => route.path.startsWith('/settings/security'))
</script>

<template>
  <div class="admin-section">
    <nav class="admin-nav">
      <NuxtLink
        to="/admin"
        :class="{ 'tab-active': isActive('/admin', true) }"
      >
        Дашборд
      </NuxtLink>
      <NuxtLink
        to="/admin/users"
        :class="{ 'tab-active': isActive('/admin/users') }"
      >
        Пользователи
      </NuxtLink>
      <NuxtLink
        to="/admin/sites"
        :class="{ 'tab-active': isActive('/admin/sites') }"
      >
        Сайты
      </NuxtLink>
      <NuxtLink
        to="/admin/access"
        :class="{ 'tab-active': isActive('/admin/access') }"
      >
        Доступы
      </NuxtLink>
      <NuxtLink
        to="/admin/consents"
        :class="{ 'tab-active': isActive('/admin/consents') }"
      >
        Согласия
      </NuxtLink>
      <NuxtLink
        to="/admin/keys"
        :class="{ 'tab-active': isActive('/admin/keys') }"
      >
        Signing Keys
      </NuxtLink>
      <NuxtLink
        to="/admin/audit"
        :class="{ 'tab-active': isActive('/admin/audit') }"
      >
        Журнал
      </NuxtLink>

      <!-- 🆕 Разделитель + ссылка на настройки безопасности -->
      <span class="admin-nav__spacer" aria-hidden="true" />
      <NuxtLink
        to="/settings/security"
        :class="{ 'tab-active': isOnSecuritySettings }"
      >
        Безопасность
      </NuxtLink>
    </nav>

    <NuxtPage />
  </div>
</template>

<style scoped lang="scss">
.admin-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.admin-nav {
  display: flex;
  gap: var(--space-1);
  border-bottom: 1px solid var(--color-border-default);
  overflow-x: auto;

  a {
    padding: var(--space-2) var(--space-3);
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    border-bottom: 2px solid transparent;
    white-space: nowrap;
    transition: color var(--transition-fast), border-color var(--transition-fast);

    &:hover { color: var(--color-text-primary); }

    &.tab-active {
      color: var(--color-primary-500);
      border-bottom-color: var(--color-primary-500);
    }
  }

  &__spacer {
    flex: 1;
    min-width: var(--space-4);
  }
}
</style>