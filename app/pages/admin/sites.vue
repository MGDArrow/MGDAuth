<script setup lang="ts">
const {
  sites, showCreate, showEdit, showSecret, newCredentials,
  form, openCreate, openEdit,
  create, saveEdit, remove, toggleActive,
  onSlugInput, onRedirectInput,
} = useAdminSites()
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
        <label class="form__field">
          <span class="form__field-label">Название</span>
          <UiInput
            v-model="form.name"
            name="siteName"
            autocomplete="off"
            placeholder="Например: My Site"
          />
        </label>

        <label class="form__field">
          <span class="form__field-label">
            Slug
            <span class="form__field-hint">— формируется из названия, можно изменить</span>
          </span>
          <UiInput
            :model-value="form.slug"
            @update:model-value="onSlugInput"
            name="siteSlug"
            autocomplete="off"
            placeholder="my-site"
          />
        </label>

        <label class="form__field">
          <span class="form__field-label">Домен</span>
          <UiInput
            v-model="form.domain"
            name="siteDomain"
            autocomplete="off"
            placeholder="например: site1.com"
          />
        </label>

        <label class="form__field">
          <span class="form__field-label">
            Redirect URIs
            <span class="form__field-hint">— по одному на строку; подставляется из домена</span>
          </span>
          <textarea
            :value="form.redirectUrisText"
            class="textarea"
            rows="4"
            placeholder="https://site1.com/api/auth/callback"
            @input="(e) => onRedirectInput((e.target as HTMLTextAreaElement).value)"
          />
        </label>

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

  &__field {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  &__field-label {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
  }

  &__field-hint {
    color: var(--color-text-muted);
    font-weight: var(--font-weight-regular);
  }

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