// app/composables/useAdminUsers.ts

export interface AdminUser {
  id: string
  email: string | null
  name: string | null
  isMainAdmin: boolean
  isActive: boolean
  createdAt: string
  roles: Array<{ id: string; siteId: string; role: string; site: { slug: string; name: string } }>
  mfa: { totp: boolean; passkeys: number }
}

export function useAdminUsers() {
  // useFetch блокирующий — не ждём вручную. data.value может быть null,
  // пока идёт запрос, но Nuxt гарантирует populate до рендера.
  const { data: users, refresh } = useFetch<AdminUser[]>('/api/admin/users')

  const showCreate = ref(false)
  const showEdit = ref(false)
  const editing = ref<AdminUser | null>(null)

  const form = reactive({
    name: '',
    email: '',
    password: '',
    isMainAdmin: false,
    isActive: true,
  })

  function openCreate() {
    form.name = ''
    form.email = ''
    form.password = ''
    form.isMainAdmin = false
    form.isActive = true
    showCreate.value = true
  }

  function openEdit(u: AdminUser) {
    editing.value = u
    form.name = u.name || ''
    form.email = u.email || ''
    form.password = ''
    form.isMainAdmin = u.isMainAdmin
    form.isActive = u.isActive
    showEdit.value = true
  }

  async function create() {
    await $fetch('/api/admin/users', {
      method: 'POST',
      body: {
        name: form.name,
        email: form.email,
        password: form.password,
        isMainAdmin: form.isMainAdmin,
      },
    })
    showCreate.value = false
    await refresh()
  }

  async function saveEdit() {
    if (!editing.value) return
    await $fetch(`/api/admin/users/${editing.value.id}`, {
      method: 'PATCH',
      body: {
        name: form.name,
        isMainAdmin: form.isMainAdmin,
        isActive: form.isActive,
        ...(form.password ? { password: form.password } : {}),
      },
    })
    showEdit.value = false
    await refresh()
  }

  async function remove(u: AdminUser) {
    if (!confirm(`Удалить пользователя «${u.name || u.email}»?`)) return
    await $fetch(`/api/admin/users/${u.id}`, { method: 'DELETE' })
    await refresh()
  }

  async function toggleActive(u: AdminUser, value: boolean) {
    await $fetch(`/api/admin/users/${u.id}`, {
      method: 'PATCH',
      body: { isActive: value },
    })
    await refresh()
  }

  return {
    users, refresh,
    showCreate, showEdit, editing, form,
    openCreate, openEdit,
    create, saveEdit, remove, toggleActive,
  }
}