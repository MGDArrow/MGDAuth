<script setup lang="ts">
definePageMeta({ middleware: 'admin' })

interface DownloadItem {
  name: string
  title: string
  description: string
  language: string
}

const { data: files, error } = await useFetch<DownloadItem[]>('/api/downloads')

const config = useRuntimeConfig()
const serverUrl = config.public.authServerUrl

const installCmd = computed(
  () => `curl -fsSL ${serverUrl}/api/downloads/install.mjs -o install.mjs && node install.mjs`,
)

const copied = ref(false)

async function copyCmd() {
  try {
    await navigator.clipboard.writeText(installCmd.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch {}
}
</script>

<template>
  <div class="download-page">
    <h1>Скачать клиент</h1>
    <p class="download-page__desc">
      Файлы для быстрой интеграции с auth-сервером в новые Nuxt-проекты.
      Инструкция — в README.
    </p>

    <!-- Автоматическая установка -->
    <section class="install-section">
      <h2 class="install-section__title">Установка одной командой</h2>
      <p class="install-section__lead">
        Откройте корневую директорию вашего Nuxt-проекта, вставьте команду
        в терминал (cmd, PowerShell или bash) и нажмите Enter. Скрипт создаст все
        файлы и дополнит <code>.env</code>.
      </p>

      <div class="install-cmd">
        <code class="install-cmd__text">{{ installCmd }}</code>
        <UiButton size="sm" variant="secondary" @click="copyCmd">
          {{ copied ? 'Скопировано ✓' : 'Копировать' }}
        </UiButton>
      </div>

      <p class="install-section__note">
        Требуется Node.js 18+ и <code>curl</code> (есть в Windows 10+, macOS и Linux из коробки).
      </p>
    </section>

    <!-- Ручная установка / отдельные файлы -->
    <section class="files-section">
      <h2 class="files-section__title">Или скачайте файлы вручную</h2>

      <!-- 🆕 Ошибка загрузки -->
      <div v-if="error" class="files-section__error">
        <p>
          Не удалось загрузить список файлов
          <span v-if="error.statusCode">({{ error.statusCode }})</span>.
        </p>
        <p class="files-section__error-hint">
          Если вы видите 403 — у главного администратора должна быть включена
          двухфакторная аутентификация. Откройте
          <NuxtLink to="/settings/security">Настройки → Безопасность</NuxtLink>
          и настройте TOTP, затем обновите эту страницу.
        </p>
      </div>

      <!-- Список файлов -->
      <ul v-else-if="files?.length" class="download-page__list">
        <li v-for="file in files" :key="file.name" class="download-page__item">
          <div class="download-page__info">
            <div class="download-page__title">{{ file.title }}</div>
            <div class="download-page__text">{{ file.description }}</div>
          </div>

          <a
            :href="`/api/downloads/${file.name}`"
            class="download-page__link"
            download
          >
            Скачать
          </a>
        </li>
      </ul>

      <!-- Пусто (файлов нет, но и ошибки нет) -->
      <p v-else class="files-section__empty">Файлы для скачивания не найдены</p>
    </section>
  </div>
</template>

<style scoped lang="scss">
.download-page {
  max-width: 760px;

  &__desc {
    color: var(--color-text-secondary);
    margin-bottom: var(--space-6);
  }

  &__list {
    list-style: none;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  &__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    padding: var(--space-4);
    background: var(--color-bg-subtle);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-md);
    transition: border-color var(--transition-fast);

    &:hover { border-color: var(--color-border-strong); }
  }

  &__title {
    font-family: var(--font-family-mono);
    font-size: var(--font-size-sm);
    color: var(--color-primary-500);
    margin-bottom: var(--space-1);
  }

  &__text {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
  }

  &__link {
    flex-shrink: 0;
    padding: var(--space-2) var(--space-4);
    background: var(--color-primary-500);
    color: var(--color-text-inverse);
    border-radius: var(--radius-md);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    transition: background var(--transition-fast);

    &:hover { background: var(--color-primary-700); }
  }
}

.install-section {
  padding: var(--space-6);
  margin-bottom: var(--space-8);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-primary-500);
  border-radius: var(--radius-lg);

  &__title {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    margin-bottom: var(--space-2);
  }

  &__lead {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-4);
    line-height: var(--font-line-normal);

    code {
      padding: 1px 5px;
      background: var(--color-bg-muted);
      border-radius: var(--radius-sm);
      font-size: 0.9em;
    }
  }

  &__note {
    margin-top: var(--space-3);
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);

    code {
      padding: 1px 5px;
      background: var(--color-bg-muted);
      border-radius: var(--radius-sm);
    }
  }
}

.install-cmd {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background: var(--color-bg-base);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-md);

  &__text {
    flex: 1;
    min-width: 0;
    padding: 0;
    background: transparent;
    font-family: var(--font-family-mono);
    font-size: var(--font-size-sm);
    color: var(--color-primary-500);
    word-break: break-all;
    line-height: var(--font-line-normal);
  }
}

.files-section {
  &__title {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    margin-bottom: var(--space-4);
  }

  /* 🆕 */
  &__error {
    padding: var(--space-4);
    background: rgba(239, 68, 68, 0.1);
    border: 1px solid var(--color-error-500);
    border-radius: var(--radius-md);
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);

    p { margin-bottom: var(--space-2); }
    p:last-child { margin-bottom: 0; }
  }

  &__error-hint {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);

    a {
      color: var(--color-primary-500);
      text-decoration: underline;
    }
  }

  &__empty {
    padding: var(--space-6);
    text-align: center;
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    background: var(--color-bg-subtle);
    border-radius: var(--radius-md);
  }
}
</style>