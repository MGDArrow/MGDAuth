<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.query.id || ''))

interface ConsentInfo {
  id: string
  site: { name: string; slug: string; domain: string | null }
  scopes: Array<{ code: string; description: string }>
}

const { data, error } = await useFetch<ConsentInfo>('/api/consent/info', {
  query: { id },
})

const loading = ref(false)

async function approve() {
  loading.value = true
  try {
    const res = await $fetch<{ redirectTo: string }>('/api/consent/approve', {
      method: 'POST',
      body: { id: id.value },
    })
    window.location.href = res.redirectTo
  } catch (e) {
    loading.value = false
  }
}

async function deny() {
  loading.value = true
  try {
    const res = await $fetch<{ redirectTo: string }>('/api/consent/deny', {
      method: 'POST',
      body: { id: id.value },
    })
    window.location.href = res.redirectTo
  } catch (e) {
    loading.value = false
  }
}
</script>

<template>
  <div class="consent">
    <div v-if="error" class="consent__error">
      <h1>Ошибка</h1>
      <p>{{ error.data?.message || 'Запрос на авторизацию недействителен' }}</p>
      <NuxtLink to="/">На главную</NuxtLink>
    </div>

    <div v-else-if="data" class="consent__card">
      <h1>Разрешить доступ?</h1>

      <p class="consent__lead">
        Сайт <strong>{{ data.site.name }}</strong>
        <span v-if="data.site.domain">({{ data.site.domain }})</span>
        запрашивает доступ к вашей учётной записи.
      </p>

      <ul class="consent__scopes">
        <li v-for="s in data.scopes" :key="s.code">
          <span class="consent__check">✓</span>
          <span>{{ s.description }}</span>
        </li>
      </ul>

      <div class="consent__actions">
        <UiButton variant="secondary" :loading="loading" @click="deny">
          Отклонить
        </UiButton>
        <UiButton :loading="loading" @click="approve">
          Разрешить
        </UiButton>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.consent {
  max-width: 480px;
  margin: var(--space-8) auto;

  &__card {
    padding: var(--space-6);
    background: var(--color-bg-subtle);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
  }

  &__lead {
    margin: var(--space-4) 0;
    color: var(--color-text-secondary);
    line-height: var(--font-line-normal);
  }

  &__scopes {
    list-style: none;
    padding: 0;
    margin: var(--space-4) 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);

    li {
      display: flex;
      align-items: flex-start;
      gap: var(--space-2);
      font-size: var(--font-size-sm);
      color: var(--color-text-secondary);
    }
  }

  &__check {
    color: var(--color-primary-500);
    font-weight: var(--font-weight-semibold);
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-6);
  }

  &__error {
    text-align: center;

    p {
      margin: var(--space-4) 0;
      color: var(--color-text-secondary);
    }
  }
}
</style>