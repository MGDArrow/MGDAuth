// app/composables/useAdminSites.ts

export interface AdminSite {
  id: string
  name: string
  slug: string
  domain: string | null
  redirectUris: string[]
  clientId: string
  isActive: boolean
}

export function useAdminSites() {
  const { data: sites, refresh } = useFetch<AdminSite[]>('/api/admin/sites')

  const showCreate = ref(false)
  const showEdit = ref(false)
  const showSecret = ref(false)
  const editing = ref<AdminSite | null>(null)
  const newCredentials = ref<{ clientId: string; clientSecret: string } | null>(null)

  const form = reactive({
    name: '',
    slug: '',
    domain: '',
    redirectUrisText: '',
    isActive: true,
  })

  function parseRedirectUris(text: string): string[] {
    return text
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
  }

  function openCreate() {
    form.name = ''
    form.slug = ''
    form.domain = ''
    form.redirectUrisText = ''
    form.isActive = true
    showCreate.value = true
  }

  function openEdit(s: AdminSite) {
    editing.value = s
    form.name = s.name
    form.domain = s.domain || ''
    form.redirectUrisText = s.redirectUris.join('\n')
    form.isActive = s.isActive
    showEdit.value = true
  }

  async function create() {
    const result = await $fetch<any>('/api/admin/sites', {
      method: 'POST',
      body: {
        name: form.name,
        slug: form.slug,
        domain: form.domain || null,
        redirectUris: parseRedirectUris(form.redirectUrisText),
      },
    })
    newCredentials.value = {
      clientId: result.clientId,
      clientSecret: result.clientSecret,
    }
    showCreate.value = false
    showSecret.value = true
    await refresh()
  }

  async function saveEdit() {
    if (!editing.value) return
    await $fetch(`/api/admin/sites/${editing.value.id}`, {
      method: 'PATCH',
      body: {
        name: form.name,
        domain: form.domain || null,
        redirectUris: parseRedirectUris(form.redirectUrisText),
        isActive: form.isActive,
      },
    })
    showEdit.value = false
    await refresh()
  }

  async function remove(s: AdminSite) {
    if (!confirm(`Удалить сайт «${s.name}»?`)) return
    await $fetch(`/api/admin/sites/${s.id}`, { method: 'DELETE' })
    await refresh()
  }

  async function toggleActive(s: AdminSite, value: boolean) {
    await $fetch(`/api/admin/sites/${s.id}`, {
      method: 'PATCH',
      body: { isActive: value },
    })
    await refresh()
  }

  return {
    sites, refresh,
    showCreate, showEdit, showSecret, editing, newCredentials,
    form, openCreate, openEdit,
    create, saveEdit, remove, toggleActive,
  }
}