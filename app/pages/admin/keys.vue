<script setup lang="ts">

interface KeyInfo {
  id: string
  kid: string
  algorithm: string
  active: boolean
  current: boolean
  createdAt: string
}

const { data: keys, refresh } = await useFetch<KeyInfo[]>('/api/admin/keys')

const rotating = ref(false)

async function rotate() {
  if (!confirm('Выпустить новый signing key? Старые ключи останутся активными для верификации.')) return
  rotating.value = true
  try {
    await $fetch('/api/admin/keys/rotate', { method: 'POST' })
    await refresh()
  } finally {
    rotating.value = false
  }
}
</script>

<template>
  <div>
    <div class="header">
      <h1>Signing Keys</h1>
      <UiButton :loading="rotating" @click="rotate">Ротировать ключ</UiButton>
    </div>

    <p class="hint">
      JWKS-эндпоинт публикует все <code>active</code> ключи. Для подписи новых
      токенов используется ключ с флагом <code>current</code>.
    </p>

    <table class="keys-table">
      <thead>
        <tr>
          <th>KID</th>
          <th>Алгоритм</th>
          <th>Current</th>
          <th>Active</th>
          <th>Создан</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="k in keys" :key="k.id">
          <td><code>{{ k.kid }}</code></td>
          <td>{{ k.algorithm }}</td>
          <td>{{ k.current ? '✓' : '' }}</td>
          <td>{{ k.active ? '✓' : '' }}</td>
          <td>{{ new Date(k.createdAt).toLocaleString() }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped lang="scss">
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-4);
}

.hint {
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  margin-bottom: var(--space-4);

  code {
    padding: 1px 4px;
    background: var(--color-bg-muted);
    border-radius: var(--radius-sm);
  }
}

.keys-table {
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
</style>