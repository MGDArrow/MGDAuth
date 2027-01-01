<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const route = useRoute()

const tabs = [
  { to: '/settings/profile', label: 'Профиль' },
  { to: '/settings/security', label: 'Безопасность' },
  { to: '/settings/sessions', label: 'Сессии' },
  { to: '/settings/consents', label: 'Доступы' },
  { to: '/settings/audit', label: 'Журнал' },
]
</script>

<template>
  <div class="settings">
    <nav class="settings__nav">
      <NuxtLink
        v-for="t in tabs"
        :key="t.to"
        :to="t.to"
        :class="{ 'tab-active': route.path === t.to }"
      >
        {{ t.label }}
      </NuxtLink>
    </nav>

    <NuxtPage />
  </div>
</template>

<style scoped lang="scss">
.settings {
  max-width: 800px;
  margin: 0 auto;

  &__nav {
    display: flex;
    gap: var(--space-1);
    margin-bottom: var(--space-6);
    border-bottom: 1px solid var(--color-border-default);
    overflow-x: auto;

    a {
      padding: var(--space-2) var(--space-4);
      color: var(--color-text-secondary);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;
      white-space: nowrap;
      transition: color var(--transition-fast), border-color var(--transition-fast);

      &:hover { color: var(--color-text-primary); }
      &.tab-active {
        color: var(--color-primary-500);
        border-bottom-color: var(--color-primary-500);
      }
    }
  }
}
</style>