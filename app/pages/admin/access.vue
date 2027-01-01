<script setup lang="ts">
const {
  users, sites, search, selectedUser, roleMap, saving, error,
  roleOptions, filteredUsers, selectUser, setRole,
} = useAdminAccess()
</script>

<template>
  <div class="access">
    <div class="access__header">
      <h1>Доступы</h1>
      <p class="access__lead">
        Выберите пользователя слева — справа появится список всех сайтов,
        где можно менять его роль.
      </p>
    </div>

    <div class="access__layout">
      <!-- Список пользователей -->
      <aside class="users-panel">
        <input
          v-model="search"
          class="users-panel__search"
          placeholder="Поиск по имени или email…"
        />

        <ul class="users-list">
          <li
            v-for="u in filteredUsers"
            :key="u.id"
            class="user-item"
            :class="{ 'user-item--active': selectedUser?.id === u.id }"
            @click="selectUser(u)"
          >
            <div class="user-item__avatar">
              {{ (u.name || u.email || '?').slice(0, 2).toUpperCase() }}
            </div>
            <div class="user-item__info">
              <div class="user-item__name">{{ u.name || 'Без имени' }}</div>
              <div class="user-item__email">{{ u.email || '—' }}</div>
            </div>
            <span
              v-if="(assignments || []).some((a) => a.user.id === u.id)"
              class="user-item__dot"
              title="Есть назначения"
            />
          </li>
        </ul>

        <p v-if="!filteredUsers.length" class="users-list__empty">Ничего не найдено</p>
      </aside>

      <!-- Панель ролей выбранного пользователя -->
      <section class="roles-panel">
        <div v-if="!selectedUser" class="roles-panel__empty">
          Выберите пользователя из списка слева
        </div>

        <template v-else>
          <header class="roles-panel__head">
            <div>
              <div class="roles-panel__name">
                {{ selectedUser.name || selectedUser.email }}
              </div>
              <div v-if="selectedUser.name" class="roles-panel__email">
                {{ selectedUser.email }}
              </div>
            </div>
          </header>

          <p v-if="error" class="roles-panel__error">{{ error }}</p>

          <div class="roles-table">
            <div class="roles-table__row roles-table__row--head">
              <div>Сайт</div>
              <div>Роль</div>
            </div>
            <div
              v-for="s in sites"
              :key="s.id"
              class="roles-table__row"
              :class="{ 'roles-table__row--saving': saving === s.id }"
            >
              <div class="roles-table__site">
                <div class="roles-table__site-name">{{ s.name }}</div>
                <code class="roles-table__site-slug">{{ s.slug }}</code>
              </div>
              <div class="roles-table__role">
                <UiSelect
                  :model-value="roleMap[s.id] || ''"
                  :options="roleOptions"
                  @update:model-value="(v) => setRole(s.id, v)"
                />
              </div>
            </div>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
.access {
  &__header {
    margin-bottom: var(--space-6);
  }

  h1 { margin-bottom: var(--space-1); }

  &__lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
  }

  &__layout {
    display: grid;
    grid-template-columns: 320px 1fr;
    gap: var(--space-6);
    align-items: start;

    @media (max-width: 900px) {
      grid-template-columns: 1fr;
    }
  }
}

.users-panel {
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  position: sticky;
  top: var(--space-4);

  &__search {
    width: 100%;
    padding: var(--space-2) var(--space-3);
    margin-bottom: var(--space-3);
    background: var(--color-bg-base);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-md);
    color: var(--color-text-primary);
    font-size: var(--font-size-sm);

    &:focus { outline: none; border-color: var(--color-border-focus); }
  }
}

.users-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 70vh;
  overflow-y: auto;

  &__empty {
    padding: var(--space-4);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    text-align: center;
  }
}

.user-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background var(--transition-fast), box-shadow var(--transition-fast);

  &:hover { background: var(--color-bg-muted); }

  &--active {
    background: var(--color-primary-100);
    /* inset-box-shadow остаётся ВНУТРИ бокса — не обрезается overflow родителя */
    box-shadow: inset 0 0 0 1px var(--color-primary-500);
  }

  &__avatar {
    width: 32px;
    height: 32px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-bg-muted);
    border-radius: var(--radius-full);
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-secondary);
  }

  &__info { flex: 1; min-width: 0; }

  &__name {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__email {
    font-size: var(--font-size-xs);
    color: var(--color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__dot {
    width: 8px;
    height: 8px;
    flex-shrink: 0;
    border-radius: 50%;
    background: var(--color-primary-500);
  }
}

.roles-panel {
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
  min-height: 200px;

  &__empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 200px;
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  &__head {
    margin-bottom: var(--space-4);
    padding-bottom: var(--space-4);
    border-bottom: 1px solid var(--color-border-default);
  }

  &__name {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--color-text-primary);
  }

  &__email {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    margin-top: 2px;
  }

  &__error {
    padding: var(--space-2) var(--space-3);
    margin-bottom: var(--space-3);
    background: rgba(239, 68, 68, 0.1);
    color: var(--color-error-500);
    border-radius: var(--radius-md);
    font-size: var(--font-size-sm);
  }
}

.roles-table {
  display: flex;
  flex-direction: column;
  gap: 2px;

  &__row {
    display: grid;
    grid-template-columns: 1fr 220px;
    gap: var(--space-4);
    align-items: center;
    padding: var(--space-3) var(--space-2);
    border-bottom: 1px solid var(--color-border-default);
    transition: opacity var(--transition-fast);

    &--head {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      color: var(--color-text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding-bottom: var(--space-2);
    }

    &--saving {
      opacity: 0.5;
    }

    &:last-child { border-bottom: none; }
  }

  &__site-name {
    font-size: var(--font-size-sm);
    color: var(--color-text-primary);
    font-weight: var(--font-weight-medium);
  }

  &__site-slug {
    font-size: var(--font-size-xs);
    padding: 1px 6px;
    background: var(--color-bg-muted);
    border-radius: var(--radius-sm);
    color: var(--color-text-secondary);
  }
}
</style>