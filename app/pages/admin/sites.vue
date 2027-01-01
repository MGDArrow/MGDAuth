<script setup lang="ts">

interface AdminSite {
  id: string
  name: string
  slug: string
  domain: string | null
  redirectUris: string[]
  clientId: string
  isActive: boolean
}

const { data: sites, refresh } = await useFetch<AdminSite[]>('/api/admin/sites')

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

function parseRedirectUris(text: string): string[] {
  return text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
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
</script>

<template>
  <div>
    <div class="admin-header">
      <h1>Сайты</h1>
      <UiButton @click="openCreate">Создать</UiButton>
    </div>

    <table class="admin-table">
      <thead>
        <tr>
          <th>Название</th>
          <th>Slug</th>
          <th>Client ID</th>
          <th>Redirect URIs</th>
          <th>Активен</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in sites" :key="s.id">
          <td>{{ s.name }}</td>
          <td><code>{{ s.slug }}</code></td>
          <td><code>{{ s.clientId }}</code></td>
          <td>
            <div v-for="uri in s.redirectUris" :key="uri" class="uri">
              {{ uri }}
            </div>
          </td>
          <td>
            <UiSwitch :model-value="s.isActive" @update:model-value="toggleActive(s, $event)" />
          </td>
          <td class="actions">
            <UiButton variant="ghost" size="sm" @click="openEdit(s)">Изменить</UiButton>
            <UiButton variant="danger" size="sm" @click="remove(s)">Удалить</UiButton>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Модалка создания -->
    <UiModal v-model="showCreate" title="Создать сайт" size="sm">
      <form class="form" @submit.prevent="create">
        <UiInput v-model="form.name" placeholder="Название" />
        <UiInput v-model="form.slug" placeholder="Slug (например: site1)" />
        <UiInput v-model="form.domain" placeholder="Домен (например: site1.com)" />

        <textarea
          v-model="form.redirectUrisText"
          class="textarea"
          rows="4"
          placeholder="Redirect URIs (по одному на строку)&#10;https://site1.com/api/auth/callback"
        />

        <div class="form__actions">
          <UiButton variant="secondary" @click="showCreate = false">Отмена</UiButton>
          <UiButton type="submit">Создать</UiButton>
        </div>
      </form>
    </UiModal>

    <!-- Модалка редактирования -->
    <UiModal v-model="showEdit" title="Редактировать сайт" size="sm">
      <form class="form" @submit.prevent="saveEdit">
        <UiInput v-model="form.name" placeholder="Название" />
        <UiInput v-model="form.domain" placeholder="Домен" />

        <textarea
          v-model="form.redirectUrisText"
          class="textarea"
          rows="4"
          placeholder="Redirect URIs (по одному на строку)"
        />

        <label class="form__check">
          <UiSwitch v-model="form.isActive" />
          <span>Активен</span>
        </label>

        <div class="form__actions">
          <UiButton variant="secondary" @click="showEdit = false">Отмена</UiButton>
          <UiButton type="submit">Сохранить</UiButton>
        </div>
      </form>
    </UiModal>

    <!-- Модалка с секретом -->
    <UiModal v-model="showSecret" title="Сайт создан" size="sm" :closable="false">
      <p class="secret-warning">
        Сохраните <strong>client secret</strong> — он показывается только один раз.
      </p>

      <div class="secret-field">
        <div class="secret-field__label">Client ID</div>
        <code class="secret-field__value">{{ newCredentials?.clientId }}</code>
      </div>

      <div class="secret-field">
        <div class="secret-field__label">Client Secret</div>
        <code class="secret-field__value">{{ newCredentials?.clientSecret }}</code>
      </div>

      <div class="form__actions">
        <UiButton @click="showSecret = false">Готово</UiButton>
      </div>
    </UiModal>
  </div>
</template>

<style scoped lang="scss">
.admin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-6);
}

.admin-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--font-size-sm);

  th,
  td {
    padding: var(--space-2) var(--space-3);
    text-align: left;
    border-bottom: 1px solid var(--color-border-default);
    vertical-align: top;
  }

  th {
    color: var(--color-text-secondary);
    font-weight: var(--font-weight-medium);
  }

  td.actions {
    display: flex;
    gap: var(--space-1);
  }
}

.uri {
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);

  &__check {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
}

.textarea {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-md);
  color: var(--color-text-primary);
  font-family: var(--font-family-mono);
  font-size: var(--font-size-sm);
  resize: vertical;

  &:focus {
    outline: none;
    border-color: var(--color-border-focus);
  }
}

.secret-warning {
  color: var(--color-error-500);
  font-size: var(--font-size-sm);
  margin-bottom: var(--space-4);
}

.secret-field {
  margin-bottom: var(--space-3);

  &__label {
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
    margin-bottom: var(--space-1);
  }

  &__value {
    display: block;
    padding: var(--space-2);
    background: var(--color-bg-muted);
    border-radius: var(--radius-sm);
    font-family: var(--font-family-mono);
    font-size: var(--font-size-sm);
    word-break: break-all;
    color: var(--color-primary-500);
  }
}
</style>