// app/composables/useAdminAccess.ts

interface UserItem { id: string; email: string | null; name: string | null }
interface SiteItem { id: string; slug: string; name: string }
interface Assignment {
  id: string
  role: string
  user: { id: string; email: string | null; name: string | null }
  site: { id: string; slug: string; name: string }
}

export function useAdminAccess() {
  const { data: users } = useFetch<UserItem[]>('/api/admin/users')
  const { data: sites } = useFetch<SiteItem[]>('/api/admin/sites')
  const { data: assignments, refresh } = useFetch<Assignment[]>('/api/admin/access')

  const search = ref('')
  const selectedUser = ref<UserItem | null>(null)
  const roleMap = ref<Record<string, string>>({})
  const saving = ref<string | null>(null)
  const error = ref('')

  const roleOptions = [
    { value: '', label: '— нет доступа —' },
    { value: 'USER', label: 'Пользователь' },
    { value: 'MANAGER', label: 'Управляющий' },
    { value: 'ADMIN', label: 'Администратор' },
  ]

  const filteredUsers = computed(() => {
    const q = search.value.trim().toLowerCase()
    if (!q) return users.value || []
    return (users.value || []).filter(
      (u) =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q),
    )
  })

  function rebuildRoleMap() {
    if (!selectedUser.value) return
    const map: Record<string, string> = {}
    for (const a of assignments.value || []) {
      if (a.user.id === selectedUser.value.id) map[a.site.id] = a.role
    }
    roleMap.value = map
  }

  function selectUser(u: UserItem) {
    selectedUser.value = u
    error.value = ''
    rebuildRoleMap()
  }

  async function setRole(siteId: string, role: string) {
    if (!selectedUser.value) return
    error.value = ''
    saving.value = siteId
    try {
      if (!role) {
        const existing = (assignments.value || []).find(
          (a) => a.user.id === selectedUser.value!.id && a.site.id === siteId,
        )
        if (existing) {
          await $fetch(`/api/admin/access/${existing.id}`, { method: 'DELETE' })
        }
      } else {
        await $fetch('/api/admin/access', {
          method: 'POST',
          body: { userId: selectedUser.value.id, siteId, role },
        })
      }
      await refresh()
      rebuildRoleMap()
    } catch (e: any) {
      error.value = e?.data?.message || 'Не удалось сохранить'
    } finally {
      saving.value = null
    }
  }

  return {
    users, sites, assignments,
    search, selectedUser, roleMap, saving, error,
    roleOptions, filteredUsers,
    selectUser, setRole,
  }
}