<script setup lang="ts">
interface Log {
  id: string
  action: string
  metadata: any
  ip: string | null
  userAgent: string | null
  createdAt: string
  user: { id: string; email: string | null; name: string | null } | null
}

interface AuditResponse {
  logs: Log[]
  total: number
  page: number
  limit: number
  totalPages: number
}

const PAGE_SIZE = 50

const actionFilter = ref('')
const page = ref(1)

// Фильтр по датам — для экспорта
const exportFrom = ref('')
const exportTo = ref('')
const exporting = ref(false)

const { data: actions } = await useFetch<string[]>('/api/admin/audit/actions')

const { data, refresh } = await useFetch<AuditResponse>('/api/admin/audit', {
  query: computed(() => ({
    action: actionFilter.value || undefined,
    page: page.value,
    limit: PAGE_SIZE,
  })),
})

const actionOptions = computed(() => [
  { value: '', label: 'Все действия' },
  ...(actions.value || []).map((a) => ({ value: a, label: a })),
])

watch(actionFilter, () => {
  if (page.value !== 1) {
    page.value = 1
  } else {
    refresh()
  }
})

watch(page, () => refresh())

const totalPages = computed(() => data.value?.totalPages || 1)
const total = computed(() => data.value?.total || 0)

const pageNumbers = computed<(number | '…')[]>(() => {
  const total = totalPages.value
  const current = page.value
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)

  const result: (number | '…')[] = [1]
  const left = Math.max(2, current - 1)
  const right = Math.min(total - 1, current + 1)

  if (left > 2) result.push('…')
  for (let i = left; i <= right; i++) result.push(i)
  if (right < total - 1) result.push('…')
  result.push(total)

  return result
})

function goTo(p: number) {
  if (p < 1 || p > totalPages.value) return
  page.value = p
}

function onPageClick(p: number) {
  goTo(p)
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function exportUrl(format: 'csv' | 'json'): string {
  const params = new URLSearchParams({ format })
  if (exportFrom.value) {
    // datetime-local → ISO
    const d = new Date(exportFrom.value)
    if (!isNaN(d.getTime())) params.set('from', d.toISOString())
  }
  if (exportTo.value) {
    const d = new Date(exportTo.value)
    if (!isNaN(d.getTime())) params.set('to', d.toISOString())
  }
  return `/api/admin/audit/export?${params.toString()}`
}

function onExportClick() {
  exporting.value = true
  // Сбрасываем через 2 сек — пользователь уже кликнул по ссылке
  setTimeout(() => {
    exporting.value = false
  }, 2000)
}
</script>

<template>
  <div>
    <h1>Журнал событий</h1>

    <div class="toolbar">
      <div class="filters">
        <UiSelect v-model="actionFilter" :options="actionOptions" />
      </div>
      <div class="total">Всего записей: <strong>{{ total }}</strong></div>
    </div>

    <div class="export-bar">
      <div class="export-bar__dates">
        <label class="export-bar__field">
          <span>С</span>
          <input
            v-model="exportFrom"
            type="datetime-local"
            class="export-bar__input"
          />
        </label>
        <label class="export-bar__field">
          <span>По</span>
          <input
            v-model="exportTo"
            type="datetime-local"
            class="export-bar__input"
          />
        </label>
      </div>

      <div class="export-bar__actions">
        <a
          :href="exportUrl('csv')"
          class="export-btn"
          download
          @click="onExportClick"
        >
          Экспорт CSV
        </a>
        <a
          :href="exportUrl('json')"
          class="export-btn"
          download
          @click="onExportClick"
        >
          Экспорт JSON
        </a>
      </div>
    </div>

    <table class="audit-table">
      <thead>
        <tr>
          <th>Дата</th>
          <th>Событие</th>
          <th>Пользователь</th>
          <th>IP</th>
          <th>Детали</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="l in data?.logs || []" :key="l.id">
          <td class="date">{{ new Date(l.createdAt).toLocaleString() }}</td>
          <td><code>{{ l.action }}</code></td>
          <td>{{ l.user?.name || l.user?.email || '—' }}</td>
          <td><code>{{ l.ip || '—' }}</code></td>
          <td class="meta">
            <code v-if="l.metadata">{{ JSON.stringify(l.metadata) }}</code>
          </td>
        </tr>

        <tr v-if="!data?.logs?.length">
          <td colspan="5" class="empty">Нет записей</td>
        </tr>
      </tbody>
    </table>

    <nav v-if="totalPages > 1" class="pagination" aria-label="Страницы журнала">
      <button
        class="pagination__btn"
        :disabled="page === 1"
        @click="onPageClick(page - 1)"
      >
        ← Назад
      </button>

      <div class="pagination__pages">
        <template v-for="(p, i) in pageNumbers" :key="`${p}-${i}`">
          <span v-if="p === '…'" class="pagination__ellipsis">…</span>
          <button
            v-else
            class="pagination__btn"
            :class="{ 'pagination__btn--active': p === page }"
            @click="onPageClick(p)"
          >
            {{ p }}
          </button>
        </template>
      </div>

      <button
        class="pagination__btn"
        :disabled="page === totalPages"
        @click="onPageClick(page + 1)"
      >
        Вперёд →
      </button>
    </nav>

    <div v-if="totalPages > 1" class="pagination__info">
      Страница {{ page }} из {{ totalPages }}
    </div>
  </div>
</template>

<style scoped lang="scss">
h1 { margin-bottom: var(--space-6); }

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.filters {
  flex: 1;
  max-width: 400px;
}

.total {
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  white-space: nowrap;

  strong { color: var(--color-text-primary); }
}

/* ─── Экспорт ─────────────────────────────────────────── */
.export-bar {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--space-4);
  padding: var(--space-4);
  margin-bottom: var(--space-4);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  flex-wrap: wrap;

  &__dates {
    display: flex;
    gap: var(--space-3);
    flex-wrap: wrap;
  }

  &__field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);

    span {
      font-size: var(--font-size-xs);
      color: var(--color-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
  }

  &__input {
    padding: var(--space-2) var(--space-3);
    background: var(--color-bg-base);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-md);
    color: var(--color-text-primary);
    font-family: var(--font-family-base);
    font-size: var(--font-size-sm);

    &:focus {
      outline: none;
      border-color: var(--color-border-focus);
    }

    // Тёмная схема для календаря
    color-scheme: dark;
  }

  &__actions {
    display: flex;
    gap: var(--space-2);
  }
}

.export-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-decoration: none;
  transition: background var(--transition-fast), border-color var(--transition-fast);

  &:hover {
    background: var(--color-bg-muted);
    border-color: var(--color-border-strong);
  }
}

/* ─── Таблица ─────────────────────────────────────────── */
.audit-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);

  th, td {
    padding: var(--space-2) var(--space-3);
    text-align: left;
    border-bottom: 1px solid var(--color-border-default);
    vertical-align: top;
  }

  th {
    color: var(--color-text-secondary);
    font-weight: var(--font-weight-medium);
  }

  .date {
    white-space: nowrap;
    color: var(--color-text-secondary);
  }

  .meta {
    font-size: var(--font-size-xs);
    max-width: 300px;

    code {
      color: var(--color-text-muted);
      word-break: break-all;
    }
  }

  .empty {
    text-align: center;
    padding: var(--space-8);
    color: var(--color-text-muted);
  }
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-6);

  &__pages {
    display: flex;
    gap: var(--space-1);
  }

  &__ellipsis {
    padding: var(--space-2) var(--space-1);
    color: var(--color-text-muted);
    user-select: none;
  }

  &__btn {
    min-width: 36px;
    padding: var(--space-2) var(--space-3);
    background: var(--color-bg-subtle);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-md);
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    cursor: pointer;
    transition: background var(--transition-fast),
                border-color var(--transition-fast),
                color var(--transition-fast);

    &:hover:not(:disabled) {
      background: var(--color-bg-muted);
      border-color: var(--color-border-strong);
      color: var(--color-text-primary);
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    &--active {
      background: var(--color-primary-500);
      border-color: var(--color-primary-500);
      color: var(--color-text-inverse);

      &:hover:not(:disabled) {
        background: var(--color-primary-700);
        border-color: var(--color-primary-700);
        color: var(--color-text-inverse);
      }
    }
  }

  &__info {
    text-align: center;
    margin-top: var(--space-3);
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
  }
}
</style>