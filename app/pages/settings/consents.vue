<script setup lang="ts">
interface ConsentItem {
  id: string
  scopes: string[]
  createdAt: string
  site: { id: string; slug: string; name: string; domain: string | null }
}

const { data: consents, refresh } = await useFetch<ConsentItem[]>('/api/account/consents')

async function revoke(id: string) {
  if (!confirm('Отозвать доступ у этого сайта?')) return
  await $fetch(`/api/account/consents/${id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <div class="consents">
    <h2 class="consents__title">Доступы сайтов</h2>
    <p class="consents__lead">
      Сайты, которым вы разрешили доступ к вашему аккаунту. При отзыве согласия сайт
      больше не сможет получать ваши данные без нового подтверждения.
    </p>

    <ul v-if="consents?.length" class="consents__list">
      <li v-for="c in consents" :key="c.id" class="consent-item">
        <div class="consent-item__info">
          <div class="consent-item__name">{{ c.site.name }}</div>
          <div class="consent-item__slug"><code>{{ c.site.slug }}</code></div>
          <div class="consent-item__scopes">
            <span v-for="s in c.scopes" :key="s" class="scope-badge">{{ s }}</span>
          </div>
        </div>
        <UiButton variant="danger" size="sm" @click="revoke(c.id)">Отозвать</UiButton>
      </li>
    </ul>

    <p v-else class="consents__empty">Вы пока не давали согласий</p>
  </div>
</template>

<style scoped lang="scss">
.consents {
  &__title { margin-bottom: var(--space-2); }
  &__lead { color: var(--color-text-secondary); font-size: var(--font-size-sm); margin-bottom: var(--space-4); }
  &__list {
    list-style: none;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  &__empty {
    padding: var(--space-6);
    text-align: center;
    color: var(--color-text-muted);
    background: var(--color-bg-subtle);
    border-radius: var(--radius-md);
  }
}

.consent-item {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-md);

  &__info { flex: 1; min-width: 0; }
  &__name { font-size: var(--font-size-sm); font-weight: var(--font-weight-medium); margin-bottom: 2px; }
  &__slug { margin-bottom: var(--space-2); code { font-size: var(--font-size-xs); } }
  &__scopes { display: flex; flex-wrap: wrap; gap: 4px; }
}

.scope-badge {
  display: inline-block;
  padding: 2px 6px;
  background: var(--color-bg-muted);
  border-radius: var(--radius-sm);
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}
</style>