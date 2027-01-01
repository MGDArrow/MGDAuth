<script setup lang="ts">
const {
  users, showCreate, showEdit, form,
  openCreate, openEdit,
  create, saveEdit, remove, toggleActive,
} = useAdminUsers()
</script>

<template>
  <div>
    <div class="admin-header">
      <h1>Пользователи</h1>
      <UiButton @click="openCreate">Создать</UiButton>
    </div>

    <table class="admin-table">
      <thead>
        <tr>
          <th>Имя</th>
          <th>Email</th>
          <th>Роли на сайтах</th>
          <th>MFA</th>
          <th>Гл. админ</th>
          <th>Активен</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="u in users" :key="u.id">
          <td>{{ u.name || '—' }}</td>
          <td>{{ u.email || '—' }}</td>
          <td>
            <template v-if="u.roles.length">
              <span v-for="r in u.roles" :key="r.id" class="role-badge">
                {{ r.site.slug }}:{{ r.role }}
              </span>
            </template>
            <span v-else class="muted">—</span>
          </td>
          <td>
            <span v-if="u.mfa.totp" class="mfa-badge">TOTP</span>
            <span v-if="u.mfa.passkeys" class="mfa-badge">
              Passkey ×{{ u.mfa.passkeys }}
            </span>
            <span v-if="!u.mfa.totp && !u.mfa.passkeys" class="muted">—</span>
          </td>
          <td>{{ u.isMainAdmin ? '✓' : '' }}</td>
          <td>
            <UiSwitch :model-value="u.isActive" @update:model-value="toggleActive(u, $event)" />
          </td>
          <td class="actions">
            <UiButton variant="ghost" size="sm" @click="openEdit(u)">Изменить</UiButton>
            <UiButton variant="danger" size="sm" @click="remove(u)">Удалить</UiButton>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Модалки — без изменений, как в прошлой версии -->
    <UiModal v-model="showCreate" title="Создать пользователя" size="sm">
      <form class="form" @submit.prevent="create">
        <UiInput v-model="form.name" placeholder="Имя" />
        <UiInput v-model="form.email" type="email" placeholder="Email" />
        <UiInput v-model="form.password" type="password" placeholder="Пароль" />
        <label class="form__check">
          <UiSwitch v-model="form.isMainAdmin" />
          <span>Главный администратор</span>
        </label>
        <div class="form__actions">
          <UiButton variant="secondary" @click="showCreate = false">Отмена</UiButton>
          <UiButton type="submit">Создать</UiButton>
        </div>
      </form>
    </UiModal>

    <UiModal v-model="showEdit" title="Редактировать пользователя" size="sm">
      <form class="form" @submit.prevent="saveEdit">
        <UiInput v-model="form.name" placeholder="Имя" />
        <UiInput v-model="form.password" type="password" placeholder="Новый пароль (оставьте пустым)" />
        <label class="form__check">
          <UiSwitch v-model="form.isMainAdmin" />
          <span>Главный администратор</span>
        </label>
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

.role-badge,
.mfa-badge {
  display: inline-block;
  padding: 2px 6px;
  margin: 1px;
  background: var(--color-bg-muted);
  border-radius: var(--radius-sm);
  font-family: var(--font-family-mono);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.mfa-badge {
  background: var(--color-primary-100);
  color: var(--color-primary-500);
}

.muted {
  color: var(--color-text-muted);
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
</style>