// app/composables/useAdminAudit.ts

export interface AuditLog {
  id: string
  action: string
  metadata: any
  ip: string | null
  userAgent: string | null
  createdAt: string
  user: { id: string; email: string | null; name: string | null } | null
}

interface AuditResponse {
  logs: AuditLog[]
  total: number
  page: number
  limit: number
  totalPages: number
}

const PAGE_SIZE = 50

export function useAdminAudit() {
  const actionFilter = ref('')
  const page = ref(1)
  const exportFrom = ref('')
  const exportTo = ref('')

  const { data: actions } = useFetch<string[]>('/api/admin/audit/actions')

  const { data, refresh } = useFetch<AuditResponse>('/api/admin/audit', {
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
    if (page.value !== 1) page.value = 1
    else refresh()
  })

  watch(page, () => refresh())

  const totalPages = computed(() => data.value?.totalPages || 1)
  const total = computed(() => data.value?.total || 0)

  const pageNumbers = computed<(number | '…')[]>(() => {
    const totalPages_ = totalPages.value
    const current = page.value
    if (totalPages_ <= 7) return Array.from({ length: totalPages_ }, (_, i) => i + 1)

    const result: (number | '…')[] = [1]
    const left = Math.max(2, current - 1)
    const right = Math.min(totalPages_ - 1, current + 1)

    if (left > 2) result.push('…')
    for (let i = left; i <= right; i++) result.push(i)
    if (right < totalPages_ - 1) result.push('…')
    result.push(totalPages_)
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
      const d = new Date(exportFrom.value)
      if (!isNaN(d.getTime())) params.set('from', d.toISOString())
    }
    if (exportTo.value) {
      const d = new Date(exportTo.value)
      if (!isNaN(d.getTime())) params.set('to', d.toISOString())
    }
    return `/api/admin/audit/export?${params.toString()}`
  }

  return {
    data, actionFilter, actionOptions, total, totalPages, page,
    pageNumbers, onPageClick, exportFrom, exportTo, exportUrl,
  }
}