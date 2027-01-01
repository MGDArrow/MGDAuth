<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

interface SiteItem {
  id: string
  name: string
  slug: string
  domain: string | null
  role: string | null
}

const { data: sites, error } = await useFetch<SiteItem[]>('/api/sites')

const roleLabel: Record<string, string> = {
  USER: 'Пользователь',
  MANAGER: 'Управляющий',
  ADMIN: 'Администратор',
}
</script>

<template>
  <div class="sites">
    <header class="sites__header">
      <h1>Сайты системы</h1>
      <p class="sites__lead">
        Все сайты, подключённые к единой авторизации. Здесь видно, на каких
        сайтах у вас есть доступ и какая роль.
      </p>
    </header>

    <div v-if="error" class="sites__error">
      Не удалось загрузить список сайтов
    </div>

    <div v-else-if="sites && sites.length" class="sites__grid">
      <article
        v-for="s in sites"
        :key="s.id"
        class="site-card"
        :class="{ 'site-card--with-role': s.role }"
      >
        <div class="site-card__head">
          <h2 class="site-card__name">{{ s.name }}</h2>
          <span v-if="s.role" class="site-card__role" :data-role="s.role">
            {{ roleLabel[s.role] || s.role }}
          </span>
        </div>
        <div class="site-card__slug"><code>{{ s.slug }}</code></div>
        <div v-if="s.domain" class="site-card__domain">{{ s.domain }}</div>
      </article>
    </div>

    <div v-else class="sites__empty">
      Пока нет активных сайтов
    </div>
  </div>
</template>

<style scoped lang="scss">
.sites {
  max-width: var(--container-lg);
  margin: 0 auto;

  &__header {
    margin-bottom: var(--space-6);
  }

  h1 { margin-bottom: var(--space-2); }

  &__lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    max-width: 620px;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: var(--space-4);
    align-items: stretch;
  }

  &__empty,
  &__error {
    padding: var(--space-8);
    text-align: center;
    color: var(--color-text-secondary);
    background: var(--color-bg-subtle);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
  }

  &__error { color: var(--color-error-500); }
}

.site-card {
  display: flex;
  flex-direction: column;
  padding: var(--space-4) var(--space-6);   /* было --space-5 → теперь --space-4 */
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  transition: border-color var(--transition-fast), box-shadow var(--transition-fast);

  &:hover {
    border-color: var(--color-border-strong);
    box-shadow: var(--shadow-sm);
  }

  &--with-role {
    border-color: var(--color-primary-500);
    box-shadow: 0 0 0 1px var(--color-primary-100);
  }

  &__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }

  &__name {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    margin: 0;
  }

  &__role {
    flex-shrink: 0;
    padding: 2px 8px;
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-medium);
    border-radius: var(--radius-full);
    background: var(--color-primary-100);
    color: var(--color-primary-500);

    &[data-role='ADMIN'] {
      background: rgba(0, 220, 130, 0.2);
    }
  }

  &__slug {
    font-size: var(--font-size-xs);
    margin-bottom: var(--space-1);
    code {
      padding: 1px 6px;
      background: var(--color-bg-muted);
      border-radius: var(--radius-sm);
      color: var(--color-text-secondary);
    }
  }

  &__domain {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin-top: auto;   /* прижимает домен к низу — выравнивает карточки */
  }
}
</style>