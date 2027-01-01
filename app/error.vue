<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const code = computed(() => props.error.statusCode || 500)
const title = computed(() => {
  if (code.value === 404) return 'Страница не найдена'
  if (code.value === 403) return 'Доступ запрещён'
  if (code.value === 401) return 'Требуется вход'
  if (code.value === 500) return 'Внутренняя ошибка'
  return 'Что-то пошло не так'
})
const message = computed(() => {
  if (code.value === 404) return 'Возможно, страница была удалена или вы ошиблись адресом.'
  if (code.value === 401) return 'Войдите, чтобы получить доступ к этой странице.'
  if (code.value === 403) return 'У вас недостаточно прав для просмотра этой страницы.'
  return props.error.statusMessage || props.error.message || 'Попробуйте повторить позже.'
})

function goHome() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="error-page">
    <div class="error-page__card">
      <div class="error-page__code">{{ code }}</div>
      <h1 class="error-page__title">{{ title }}</h1>
      <p class="error-page__message">{{ message }}</p>
      <div class="error-page__actions">
        <UiButton @click="goHome">На главную</UiButton>
        <UiButton variant="ghost" @click="() => $router.back()">Назад</UiButton>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.error-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-6);
  background: var(--color-bg-base);

  &__card {
    max-width: 480px;
    padding: var(--space-8);
    text-align: center;
    background: var(--color-bg-subtle);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
  }

  &__code {
    font-size: 72px;
    font-weight: var(--font-weight-semibold);
    color: var(--color-primary-500);
    line-height: 1;
    margin-bottom: var(--space-4);
  }

  &__title { margin-bottom: var(--space-3); }

  &__message {
    color: var(--color-text-secondary);
    margin-bottom: var(--space-6);
    line-height: var(--font-line-normal);
  }

  &__actions {
    display: flex;
    gap: var(--space-2);
    justify-content: center;
  }
}
</style>