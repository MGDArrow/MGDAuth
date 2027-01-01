<script setup lang="ts">
interface SessionItem {
  id: string
  createdAt: string
  expiresAt: string
  ip: string | null
  userAgent: string | null
  current: boolean
}

const { data: sessions, refresh } = await useFetch<SessionItem[]>('/api/account/sessions')

async function revoke(id: string) {
  if (!confirm('Завершить эту сессию?')) return
  await $fetch(`/api/account/sessions/${id}`, { method: 'DELETE' })
  await refresh()
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('ru-RU')
}
</script>

<template>
  <div class="sessions">
    <h2 class="sessions__title">Активные сессии</h2>
    <p class="sessions__lead">
      Все устройства, с которых выполнен вход в ваш аккаунт. При подозрительной активности —
      завершите сессию.
    </p>

    <ul v-if="sessions?.length" class="sessions__list">
      <li v-for="s in sessions" :key="s.id" class="session-item">
        <div class="session-item__info">
          <div class="session-item__meta">
            <span class="session-item__ip">{{ s.ip || '—' }}</span>
            <span v-if="s.current" class="session-item__badge">текущая</span>
          </div>
          <div class="session-item__ua">{{ s.userAgent || 'Unknown device' }}</div>
          <div class="session-item__dates">
            Вход: {{ formatDate(s.createdAt) }} · Истекает: {{ formatDate(s.expiresAt) }}
          </div>
        </div>
        <UiButton
          v-if="!s.current"
          variant="danger"
          size="sm"
          @click="revoke(s.id)"
        >
          Завершить
        </UiButton>
      </li>
    </ul>

    <p v-else class="sessions__empty">Активных сессий не найдено</p>
  </div>
</template>

<style scoped lang="scss">
.sessions {
  &__title { margin-bottom: var(--space-2); }
  &__lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-4);
  }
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

.session-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-md);

  &__info { flex: 1; min-width: 0; }
  &__meta { display: flex; align-items: center; gap: var(--space-2); margin-bottom: 2px; }
  &__ip { font-family: var(--font-family-mono); font-size: var(--font-size-sm); color: var(--color-text-primary); }
  &__badge {
    padding: 1px 8px;
    background: var(--color-primary-100);
    color: var(--color-primary-500);
    border-radius: var(--radius-full);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-medium);
  }
  &__ua {
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin-bottom: 2px;
  }
  &__dates { font-size: var(--font-size-xs); color: var(--color-text-muted); }
}
</style>