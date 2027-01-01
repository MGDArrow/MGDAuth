<script setup lang="ts">
const { data: stats } = await useFetch<{ users: number; sites: number; access: number }>(
  '/api/admin/stats',
)

const revoking = ref(false)

async function forceLogoutAll() {
  if (
    !confirm(
      'Отозвать ВСЕ сессии всех пользователей?\n\nВсе, кроме вас, будут разлогинены. Действие необратимо.',
    )
  ) {
    return
  }

  revoking.value = true
  try {
    const res = await $fetch<{ sessionsDeleted: number; tokensRevoked: number }>(
      '/api/admin/sessions/revoke-all',
      { method: 'POST' },
    )
    alert(
      `Готово.\nСессий удалено: ${res.sessionsDeleted}\nRefresh-токенов отозвано: ${res.tokensRevoked}`,
    )
  } catch (e: any) {
    alert(e?.data?.message || 'Не удалось выполнить')
  } finally {
    revoking.value = false
  }
}
</script>

<template>
  <div>
    <h1>Дашборд</h1>

    <div class="dashboard-stats">
      <div class="stat-card">
        <div class="stat-card__value">{{ stats?.users ?? '—' }}</div>
        <div class="stat-card__label">Пользователей</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__value">{{ stats?.sites ?? '—' }}</div>
        <div class="stat-card__label">Сайтов</div>
      </div>
      <div class="stat-card">
        <div class="stat-card__value">{{ stats?.access ?? '—' }}</div>
        <div class="stat-card__label">Назначений ролей</div>
      </div>
    </div>

    <section class="danger-zone">
      <h2 class="danger-zone__title">Опасные действия</h2>
      <p class="danger-zone__hint">
        Отзывает все сессии и refresh-токены всех пользователей, кроме вашей
        текущей сессии. Используйте при инциденте безопасности.
      </p>
      <UiButton variant="danger" :loading="revoking" @click="forceLogoutAll">
        Отозвать все сессии всех пользователей
      </UiButton>
    </section>
  </div>
</template>

<style scoped lang="scss">
.dashboard-stats {
  display: flex;
  gap: var(--space-4);
  margin-top: var(--space-6);
}

.stat-card {
  padding: var(--space-4) var(--space-6);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);

  &__value {
    font-size: var(--font-size-3xl);
    font-weight: var(--font-weight-semibold);
    color: var(--color-primary-500);
  }

  &__label {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }
}

.danger-zone {
  margin-top: var(--space-8);
  padding: var(--space-6);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-error-500);
  border-radius: var(--radius-lg);

  &__title {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    color: var(--color-error-500);
    margin: 0 0 var(--space-2);
  }

  &__hint {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    line-height: var(--font-line-normal);
    margin: 0 0 var(--space-4);
    max-width: 600px;
  }
}
</style>