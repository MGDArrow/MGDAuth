<script setup lang="ts">
const { user, fetchUser, logout } = useAuth()
await fetchUser()

const initials = computed(() => {
  const source = user.value?.name || user.value?.email || ''
  if (!source) return '?'
  const parts = source.split(/[\s@._-]+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return source.slice(0, 2).toUpperCase()
})

const roleLabel = computed(() => {
  if (user.value?.isMainAdmin) return 'Главный администратор'
  if (user.value?.roles.length) {
    const r = user.value.roles[0]
    const map: Record<string, string> = {
      USER: 'Пользователь',
      MANAGER: 'Управляющий',
      ADMIN: 'Администратор',
    }
    return `${map[r.role] || r.role} · ${r.siteName}`
  }
  return 'Пользователь'
})
</script>

<template>
  <div class="home">
    <div v-if="user" class="profile-card">
      <div class="profile-card__avatar">{{ initials }}</div>
      <h1 class="profile-card__name">{{ user.name || user.email }}</h1>
      <p class="profile-card__role">{{ roleLabel }}</p>

      <ul class="profile-card__info">
        <li v-if="user.email">
          <span class="info-label">Email</span>
          <span class="info-value">{{ user.email }}</span>
        </li>
        <li v-if="user.phone">
          <span class="info-label">Телефон</span>
          <span class="info-value">{{ user.phone }}</span>
        </li>
      </ul>

      <p v-if="!user.isMainAdmin && user.roles.length === 0" class="profile-card__notice">
        У вас пока нет ролей ни на одном сайте. Обратитесь к администратору.
      </p>

      <div class="profile-card__actions">
        <UiButton variant="secondary" @click="navigateTo('/settings/profile')">
          Профиль
        </UiButton>
        <UiButton variant="secondary" @click="navigateTo('/settings/security')">
          Безопасность
        </UiButton>
        <UiButton v-if="user.isMainAdmin" @click="navigateTo('/admin')">
          Админ-панель
        </UiButton>
        <UiButton variant="ghost" @click="logout">Выйти</UiButton>
      </div>
    </div>

    <AuthLoginForm v-else />
  </div>
</template>

<style scoped lang="scss">
.home {
  display: flex;
  justify-content: center;
  padding: var(--space-8) 0;
}

.profile-card {
  width: 100%;
  max-width: 460px;
  padding: var(--space-8);
  background: linear-gradient(180deg, var(--color-bg-subtle), var(--color-bg-base));
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  text-align: center;

  &__avatar {
    width: 84px;
    height: 84px;
    margin: 0 auto var(--space-4);
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-primary-100);
    color: var(--color-primary-500);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-semibold);
    border-radius: var(--radius-full);
    border: 2px solid var(--color-primary-500);
  }

  &__name { font-size: var(--font-size-xl); margin-bottom: var(--space-1); }
  &__role { color: var(--color-text-muted); font-size: var(--font-size-sm); margin-bottom: var(--space-6); }

  &__info {
    list-style: none;
    padding: 0;
    margin: 0 0 var(--space-6);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    text-align: left;

    li {
      display: flex;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-2) var(--space-3);
      background: var(--color-bg-muted);
      border-radius: var(--radius-md);
    }
  }

  &__notice {
    padding: var(--space-3);
    margin-bottom: var(--space-4);
    background: var(--color-primary-100);
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    border-radius: var(--radius-md);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-2);
  }
}

.info-label { color: var(--color-text-muted); font-size: var(--font-size-sm); }
.info-value { color: var(--color-text-primary); font-size: var(--font-size-sm); word-break: break-all; }
</style>