<script setup lang="ts">
interface AuditEntry {
  id: string
  action: string
  ip: string | null
  userAgent: string | null
  createdAt: string
}

const { data: logs } = await useFetch<AuditEntry[]>('/api/account/audit', {
  query: { limit: 50 },
})

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('ru-RU')
}
</script>

<template>
  <div class="audit">
    <h2 class="audit__title">Последние события</h2>
    <p class="audit__lead">Ваши недавние действия и входы — для контроля безопасности.</p>

    <table v-if="logs?.length" class="audit__table">
      <thead>
        <tr>
          <th>Дата</th>
          <th>Событие</th>
          <th>IP</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="l in logs" :key="l.id">
          <td class="date">{{ formatDate(l.createdAt) }}</td>
          <td><code>{{ l.action }}</code></td>
          <td><code>{{ l.ip || '—' }}</code></td>
        </tr>
      </tbody>
    </table>
    <p v-else class="audit__empty">Событий не найдено</p>
  </div>
</template>

<style scoped lang="scss">
.audit {
  &__title { margin-bottom: var(--space-2); }
  &__lead { color: var(--color-text-secondary); font-size: var(--font-size-sm); margin-bottom: var(--space-4); }
  &__table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-sm);

    th, td {
      padding: var(--space-2) var(--space-3);
      text-align: left;
      border-bottom: 1px solid var(--color-border-default);
    }
    th { color: var(--color-text-secondary); font-weight: var(--font-weight-medium); }
    .date { white-space: nowrap; color: var(--color-text-secondary); }
    code { font-size: var(--font-size-xs); }
  }
  &__empty {
    padding: var(--space-6);
    text-align: center;
    color: var(--color-text-muted);
    background: var(--color-bg-subtle);
    border-radius: var(--radius-md);
  }
}
</style>