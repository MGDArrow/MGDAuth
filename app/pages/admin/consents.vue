<script setup lang="ts">

interface ConsentItem {
  id: string
  scopes: string[]
  createdAt: string
  user: { id: string; email: string | null; name: string | null }
  site: { id: string; slug: string; name: string }
}

const { data: consents, refresh } = await useFetch<ConsentItem[]>('/api/admin/consents')

async function revoke(id: string) {
  if (!confirm('Отозвать согласие?')) return
  await $fetch(`/api/admin/consents/${id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <div>
    <h1>Согласия пользователей</h1>

    <table class="consents-table">
      <thead>
        <tr>
          <th>Пользователь</th>
          <th>Сайт</th>
          <th>Scopes</th>
          <th>Дата</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="c in consents" :key="c.id">
          <td>{{ c.user.name || c.user.email || c.user.id }}</td>
          <td>{{ c.site.name }} <code>{{ c.site.slug }}</code></td>
          <td>
            <span v-for="s in c.scopes" :key="s" class="scope-badge">{{ s }}</span>
          </td>
          <td>{{ new Date(c.createdAt).toLocaleString() }}</td>
          <td>
            <UiButton variant="danger" size="sm" @click="revoke(c.id)">Отозвать</UiButton>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped lang="scss">
h1 {
  margin-bottom: var(--space-6);
}

.consents-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);

  th,
  td {
    padding: var(--space-2) var(--space-3);
    text-align: left;
    border-bottom: 1px solid var(--color-border-default);
  }

  th {
    color: var(--color-text-secondary);
    font-weight: var(--font-weight-medium);
  }
}

.scope-badge {
  display: inline-block;
  padding: 2px 6px;
  margin: 1px;
  background: var(--color-bg-muted);
  border-radius: var(--radius-sm);
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}
</style>