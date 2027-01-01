<script setup lang="ts">
const { fetchUser } = useAuth()

const {
  profile, name, email, phone, currentPasswordForEmail,
  loading: profileLoading, msg: profileMsg, error: profileError,
  phoneError, emailError, emailPasswordError,
  emailChanged, save: saveProfile,
} = await useProfileUpdate()

const {
  currentPassword, newPassword, newPassword2,
  loading: passwordLoading, msg: passwordMsg, error: passwordError,
  currentPasswordError, newPasswordError, newPassword2Error,
  change: changePassword,
} = useProfilePassword()

const {
  show: showDelete, password: deletePassword, confirmText: deleteConfirm,
  loading: deleteLoading, error: deleteError, confirmError: deleteConfirmError,
  remove: deleteAccount,
} = useProfileDelete()

// Ресенд письма — тривиальная операция, оставляем в компоненте
const resendLoading = ref(false)
const resendMsg = ref('')
const resendError = ref('')

async function resendVerification() {
  resendError.value = ''
  resendMsg.value = ''
  resendLoading.value = true
  try {
    await $fetch('/api/auth/email/resend', { method: 'POST' })
    resendMsg.value = 'Письмо отправлено. Проверьте почту.'
  } catch (e: any) {
    resendError.value = e?.data?.message || e?.message || 'Не удалось отправить письмо'
  } finally {
    resendLoading.value = false
  }
}

const initials = computed(() => {
  const source = profile.value?.name || profile.value?.email || ''
  if (!source) return '?'
  const parts = source.split(/[\s@._-]+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return source.slice(0, 2).toUpperCase()
})

const memberSince = computed(() => {
  if (!profile.value?.createdAt) return ''
  return new Date(profile.value.createdAt).toLocaleDateString('ru-RU')
})
</script>

<template>
  <div class="profile">
    <div v-if="profile?.email && !profile.emailVerified" class="verify-banner">
      <div class="verify-banner__icon">✉️</div>
      <div class="verify-banner__body">
        <div class="verify-banner__title">Email не подтверждён</div>
        <div class="verify-banner__text">
          На адрес <strong>{{ profile.email }}</strong> было отправлено письмо
          со ссылкой для подтверждения. Не получили?
        </div>
        <p v-if="resendMsg" class="verify-banner__msg verify-banner__msg--ok">
          {{ resendMsg }}
        </p>
        <p v-if="resendError" class="verify-banner__msg verify-banner__msg--err">
          {{ resendError }}
        </p>
      </div>
      <UiButton
        size="sm"
        variant="secondary"
        :loading="resendLoading"
        @click="resendVerification"
      >
        Отправить ещё раз
      </UiButton>
    </div>

    <header class="profile__header">
      <div class="profile__avatar">{{ initials }}</div>
      <div class="profile__meta">
        <h2 class="profile__name">
          {{ profile?.name || 'Без имени' }}
          <span v-if="profile?.emailVerified" class="verified-badge" title="Email подтверждён">
            ✓
          </span>
        </h2>
        <div class="profile__email">{{ profile?.email }}</div>
        <div v-if="profile?.phone" class="profile__phone">{{ profile.phone }}</div>
        <div class="profile__since">На сайте с {{ memberSince }}</div>
      </div>
    </header>

    <section class="card">
      <h3 class="card__title">Основная информация</h3>
      <form class="form" @submit.prevent="saveProfile" novalidate>
        <label class="field">
          <span class="field__label">Имя</span>
          <UiInput
            v-model="name"
            name="name"
            autocomplete="name"
            placeholder="Как вас называть"
          />
        </label>
        <label class="field">
          <span class="field__label">Email</span>
          <UiInput
            v-model="email"
            type="email"
            name="email"
            autocomplete="email"
            placeholder="email@example.com"
            :error="emailError"
          />
        </label>
        <label class="field">
          <span class="field__label">Телефон</span>
          <UiInput
            v-model="phone"
            type="tel"
            name="phone"
            autocomplete="tel"
            placeholder="+7 900 000-00-00"
            :error="phoneError"
          />
        </label>
        <label v-if="emailChanged" class="field">
          <span class="field__label">
            Текущий пароль
            <span class="field__hint">— для подтверждения смены email</span>
          </span>
          <UiInput
            v-model="currentPasswordForEmail"
            type="password"
            name="currentPasswordForEmail"
            autocomplete="current-password"
            placeholder="Введите текущий пароль"
            :error="emailPasswordError"
          />
        </label>

        <p v-if="profileError" class="msg msg--error">{{ profileError }}</p>
        <p v-if="profileMsg" class="msg msg--ok">{{ profileMsg }}</p>

        <div class="form__actions">
          <UiButton type="submit" :loading="profileLoading">Сохранить</UiButton>
        </div>
      </form>
    </section>

    <section v-if="profile?.hasPassword" class="card">
      <h3 class="card__title">Смена пароля</h3>
      <form class="form" @submit.prevent="changePassword" novalidate>
        <label class="field">
          <span class="field__label">
            Текущий пароль
            <span class="field__hint">— тот, которым вы входите сейчас</span>
          </span>
          <UiInput
            v-model="currentPassword"
            type="password"
            name="currentPassword"
            autocomplete="current-password"
            placeholder="Введите текущий пароль"
            :error="currentPasswordError"
          />
        </label>
        <label class="field">
          <span class="field__label">
            Новый пароль
            <span class="field__hint">— минимум 8 символов</span>
          </span>
          <UiInput
            v-model="newPassword"
            type="password"
            name="newPassword"
            autocomplete="new-password"
            placeholder="Минимум 8 символов"
            :error="newPasswordError"
          />
        </label>
        <label class="field">
          <span class="field__label">
            Повторите новый пароль
            <span class="field__hint">— чтобы убедиться, что не опечатались</span>
          </span>
          <UiInput
            v-model="newPassword2"
            type="password"
            name="newPassword2"
            autocomplete="new-password"
            placeholder="Введите новый пароль ещё раз"
            :error="newPassword2Error"
          />
        </label>

        <p v-if="passwordError" class="msg msg--error">{{ passwordError }}</p>
        <p v-if="passwordMsg" class="msg msg--ok">{{ passwordMsg }}</p>

        <div class="form__actions">
          <UiButton type="submit" :loading="passwordLoading">Изменить пароль</UiButton>
        </div>
      </form>
    </section>

    <section v-if="!profile?.isMainAdmin" class="card card--danger">
      <h3 class="card__title">Удаление аккаунта</h3>
      <p class="card__hint">
        Аккаунт и все связанные данные (роли, сессии, согласия) будут удалены
        безвозвратно. Действие необратимо.
      </p>

      <div v-if="!showDelete">
        <UiButton variant="danger" @click="showDelete = true">Удалить аккаунт</UiButton>
      </div>

      <form v-else class="form" @submit.prevent="deleteAccount" novalidate>
        <label v-if="profile?.hasPassword" class="field">
          <span class="field__label">Пароль</span>
          <UiInput
            v-model="deletePassword"
            type="password"
            name="deletePassword"
            autocomplete="current-password"
            placeholder="Для подтверждения"
          />
        </label>
        <label class="field">
          <span class="field__label">Введите DELETE для подтверждения</span>
          <UiInput
            v-model="deleteConfirm"
            name="deleteConfirm"
            autocomplete="off"
            placeholder="DELETE"
            :error="deleteConfirmError"
          />
        </label>
        <p v-if="deleteError" class="msg msg--error">{{ deleteError }}</p>
        <div class="form__actions">
          <UiButton variant="ghost" @click="showDelete = false">Отмена</UiButton>
          <UiButton type="submit" variant="danger" :loading="deleteLoading">
            Удалить навсегда
          </UiButton>
        </div>
      </form>
    </section>
  </div>
</template>

<style scoped lang="scss">
.profile {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);

  &__header {
    display: flex;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-4);
    background: var(--color-bg-subtle);
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
  }

  &__avatar {
    width: 64px;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-primary-100);
    color: var(--color-primary-500);
    font-size: var(--font-size-xl);
    font-weight: var(--font-weight-semibold);
    border-radius: var(--radius-full);
    flex-shrink: 0;
  }

  &__meta { min-width: 0; }

  &__name {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    margin: 0;
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  &__email, &__phone {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-top: 2px;
  }

  &__since {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
    margin-top: var(--space-1);
  }
}

.verified-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  background: var(--color-primary-500);
  color: var(--color-text-inverse);
  border-radius: 50%;
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
}

.verify-banner {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  background: rgba(234, 179, 8, 0.1);
  border: 1px solid rgba(234, 179, 8, 0.4);
  border-radius: var(--radius-lg);

  &__icon {
    font-size: 20px;
    line-height: 1;
    flex-shrink: 0;
  }

  &__body { flex: 1; min-width: 0; }

  &__title {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: #eab308;
    margin-bottom: var(--space-1);
  }

  &__text {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    line-height: var(--font-line-normal);

    strong { color: var(--color-text-primary); }
  }

  &__msg {
    margin-top: var(--space-2);
    font-size: var(--font-size-xs);

    &--ok { color: var(--color-primary-500); }
    &--err { color: var(--color-error-500); }
  }
}

.card {
  padding: var(--space-6);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);

  &--danger { border-color: var(--color-error-500); }

  &__title {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    margin-bottom: var(--space-4);
  }

  &__hint {
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-4);
    line-height: var(--font-line-normal);
  }
}

.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);

  &__actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--space-2);
    margin-top: var(--space-2);
  }
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);

  &__label {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--color-text-secondary);
  }

  &__hint {
    color: var(--color-text-muted);
    font-weight: var(--font-weight-regular);
  }
}

.msg {
  font-size: var(--font-size-sm);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);

  &--error {
    color: var(--color-error-500);
    background: rgba(239, 68, 68, 0.1);
  }

  &--ok {
    color: var(--color-primary-500);
    background: var(--color-primary-100);
  }
}
</style>