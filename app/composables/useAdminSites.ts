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

// ─── Черновик формы создания в localStorage на 5 минут ───────
const DRAFT_KEY = 'mgd-admin-site-draft'
const DRAFT_TTL = 5 * 60 * 1000

interface SiteDraft {
  name: string
  slug: string
  domain: string
  redirectUrisText: string
  isActive: boolean
  slugTouched: boolean
  redirectTouched: boolean
  savedAt: number
}

function loadDraft(): SiteDraft | null {
  if (!import.meta.client) return null
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const draft = JSON.parse(raw) as SiteDraft
    if (!draft.savedAt || Date.now() - draft.savedAt > DRAFT_TTL) {
      localStorage.removeItem(DRAFT_KEY)
      return null
    }
    return draft
  } catch {
    return null
  }
}

function persistDraft(draft: SiteDraft) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
  } catch {
    // quota / private mode — игнорируем
  }
}

function clearDraft() {
  if (!import.meta.client) return
  try {
    localStorage.removeItem(DRAFT_KEY)
  } catch {}
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

function defaultRedirectUri(domain: string): string {
  const d = domain
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '')
  if (!d) return ''
  return `https://${d}/api/auth/callback`
}

export function useAdminSites() {
  const { data: sites, refresh } = useFetch<AdminSite[]>('/api/admin/sites')

  const showCreate = ref(false)
  const showEdit = ref(false)
  const showSecret = ref(false)
  const editing = ref<AdminSite | null>(null)
  const newCredentials = ref<{ clientId: string; clientSecret: string } | null>(null)

  // Флаги, отключающие автогенерацию после ручного ввода
  const slugTouched = ref(false)
  const redirectTouched = ref(false)
  // Защита от срабатывания watcher'ов во время заполнения формы
  const loadingForm = ref(false)

  const form = reactive({
    name: '',
    slug: '',
    domain: '',
    redirectUrisText: '',
    isActive: true,
  })

  // ─── Сохранение черновика (debounce) ────────────────────
  let saveTimer: ReturnType<typeof setTimeout> | null = null

  function scheduleSave() {
    if (!import.meta.client || !showCreate.value || loadingForm.value) return
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = setTimeout(() => {
      persistDraft({
        name: form.name,
        slug: form.slug,
        domain: form.domain,
        redirectUrisText: form.redirectUrisText,
        isActive: form.isActive,
        slugTouched: slugTouched.value,
        redirectTouched: redirectTouched.value,
        savedAt: Date.now(),
      })
    }, 300)
  }

  // ─── Автогенерация slug из name ────────────────────────
  watch(
    () => form.name,
    (v) => {
      if (loadingForm.value) return
      if (!slugTouched.value) {
        form.slug = slugify(v)
      }
      scheduleSave()
    },
  )

  // ─── Автоподстановка redirect URI из domain ────────────
  watch(
    () => form.domain,
    (v) => {
      if (loadingForm.value) return
      if (!redirectTouched.value) {
        form.redirectUrisText = defaultRedirectUri(v)
      }
      scheduleSave()
    },
  )

  watch(() => form.isActive, scheduleSave)

  // ─── Обработчики ручного ввода ─────────────────────────
  function onSlugInput(v: string) {
    form.slug = v
    // Пустое значение = откат к автогенерации
    slugTouched.value = !!v
    scheduleSave()
  }

  function onRedirectInput(v: string) {
    form.redirectUrisText = v
    redirectTouched.value = !!v
    scheduleSave()
  }

  function parseRedirectUris(text: string): string[] {
    return text
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
  }

  function openCreate() {
    loadingForm.value = true
    const draft = loadDraft()

    if (draft) {
      form.name = draft.name
      form.slug = draft.slug
      form.domain = draft.domain
      form.redirectUrisText = draft.redirectUrisText
      form.isActive = draft.isActive
      slugTouched.value = draft.slugTouched
      redirectTouched.value = draft.redirectTouched
    } else {
      form.name = ''
      form.slug = ''
      form.domain = ''
      form.redirectUrisText = ''
      form.isActive = true
      slugTouched.value = false
      redirectTouched.value = false
    }

    showCreate.value = true
    nextTick(() => {
      loadingForm.value = false
    })
  }

  function openEdit(s: AdminSite) {
    loadingForm.value = true
    editing.value = s
    form.name = s.name
    form.domain = s.domain || ''
    form.redirectUrisText = s.redirectUris.join('\n')
    form.isActive = s.isActive
    // При редактировании автогенерация не нужна
    slugTouched.value = true
    redirectTouched.value = true
    showEdit.value = true
    nextTick(() => {
      loadingForm.value = false
    })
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
    clearDraft()
    slugTouched.value = false
    redirectTouched.value = false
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
    form, slugTouched, redirectTouched,
    openCreate, openEdit,
    create, saveEdit, remove, toggleActive,
    onSlugInput, onRedirectInput,
  }
}