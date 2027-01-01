<script setup lang="ts">
const { fetchUser } = useAuth()

interface Profile {
  id: string
  email: string | null
  name: string | null
  phone: string | null
  emailVerified: boolean
  isMainAdmin: boolean
  createdAt: string
  hasPassword: boolean
}

const { data: profile, refresh } = await useFetch<Profile>('/api/account/profile')

const name = ref(profile.value?.name || '')
const email = ref(profile.value?.email || '')
const phone = ref(profile.value?.phone || '')
const currentPasswordForEmail = ref('')

const profileLoading = ref(false)
const profileMsg = ref('')
const profileError = ref('')
const phoneError = ref('')
const emailError = ref('')
const emailPasswordError = ref('')

const currentPassword = ref('')
const newPassword = ref('')
const newPassword2 = ref('')
const passwordLoading = ref(false)
const passwordMsg = ref('')
const passwordError = ref('')
const currentPasswordError = ref('')
const newPasswordError = ref('')
const newPassword2Error = ref('')

const showDelete = ref(false)
const deletePassword = ref('')
const deleteConfirm = ref('')
const deleteLoading = ref(false)
const deleteError = ref('')
const deleteConfirmError = ref('')

const resendLoading = ref(false)
const resendMsg = ref('')
const resendError = ref('')

const emailChanged = computed(
  () => (email.value || '').trim().toLowerCase() !== (profile.value?.email || '').toLowerCase(),
)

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

watch(emailChanged, (changed) => {
  if (!changed) {
    currentPasswordForEmail.value = ''
    emailPasswordError.value = ''
  }
})

async function saveProfile() {
  profileError.value = ''
  profileMsg.value = ''
  phoneError.value = ''
  emailError.value = ''
  emailPasswordError.value = ''

  let ok = true

  const trimmedEmail = (email.value || '').trim()
  if (!trimmedEmail) {
    emailError.value = 'Email обязателен'
    ok = false
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    emailError.value = 'Некорректный email'
    ok = false
  }

  const trimmedPhone = (phone.value || '').trim()
  if (trimmedPhone && !/^[+\d][\d\s\-()]{6,19}$/.test(trimmedPhone)) {
    phoneError.value = 'Некорректный телефон'
    ok = false
  }

  if (emailChanged.value && !currentPasswordForEmail.value) {
    emailPasswordError.value = 'Введите текущий пароль для смены email'
    ok = false
  }

  if (!ok) return

  profileLoading.value = true
  try {
    await $fetch('/api/account/profile', {
      method: 'PATCH',
      body: {
        name: name.value,
        email: trimmedEmail,
        phone: trimmedPhone,
        currentPassword: emailChanged.value ? currentPasswordForEmail.value : undefined,
      },
    })
    profileMsg.value = 'Профиль обновлён'
    currentPasswordForEmail.value = ''
    await refresh()
    await fetchUser()
  } catch (e: any) {
    const code = e?.statusCode || e?.data?.statusCode
    const msg = e?.data?.message || e?.message || ''

    if (code === 401 && msg.toLowerCase().includes('парол')) {
      emailPasswordError.value = 'Неверный пароль'
    } else if (code === 400 && msg.toLowerCase().includes('email')) {
      emailError.value = msg
    } else {
      profileError.value = msg || 'Ошибка сохранения'
    }
  } finally {
    profileLoading.value = false
  }
}

async function changePassword() {
  passwordError.value = ''
  passwordMsg.value = ''
  currentPasswordError.value = ''
  newPasswordError.value = ''
  newPassword2Error.value = ''

  let ok = true

  if (!currentPassword.value) {
    currentPasswordError.value = 'Введите текущий пароль'
    ok = false
  }
  if (!newPassword.value) {
    newPasswordError.value = 'Введите новый пароль'
    ok = false
  } else {
    const err = validatePassword(newPasswordError.value)
  if (err) {
    newPasswordError.value = err
    ok = false
  }
  }
  if (newPassword.value !== newPassword2.value) {
    newPassword2Error.value = 'Пароли не совпадают'
    ok = false
  }

  if (!ok) return

  passwordLoading.value = true
  try {
    await $fetch('/api/account/password', {
      method: 'PATCH',
      body: { currentPassword: currentPassword.value, newPassword: newPassword.value },
    })
    passwordMsg.value = 'Пароль изменён. Остальные сессии закрыты.'
    currentPassword.value = ''
    newPassword.value = ''
    newPassword2.value = ''
  } catch (e: any) {
    const code = e?.statusCode || e?.data?.statusCode
    const msg = e?.data?.message || e?.message || ''

    if (code === 401) {
      currentPasswordError.value = 'Неверный текущий пароль'
    } else {
      passwordError.value = msg || 'Не удалось изменить пароль'
    }
  } finally {
    passwordLoading.value = false
  }
}

async function deleteAccount() {
  deleteError.value = ''
  deleteConfirmError.value = ''

  if (deleteConfirm.value !== 'DELETE') {
    deleteConfirmError.value = 'Введите DELETE для подтверждения'
    return
  }

  deleteLoading.value = true
  try {
    await $fetch('/api/account/delete', {
      method: 'POST',
      body: { password: deletePassword.value, confirm: deleteConfirm.value },
    })
    await navigateTo('/')
  } catch (e: any) {
    deleteError.value = e?.data?.message || e?.message || 'Не удалось удалить аккаунт'
  } finally {
    deleteLoading.value = false
  }
}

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
          <UiInput v-model="name" placeholder="Как вас называть" />
        </label>
        <label class="field">
          <span class="field__label">Email</span>
          <UiInput v-model="email" type="email" placeholder="email@example.com" :error="emailError" />
        </label>
        <label class="field">
          <span class="field__label">Телефон</span>
          <UiInput v-model="phone" placeholder="+7 900 000-00-00" :error="phoneError" />
        </label>
        <label v-if="emailChanged" class="field">
          <span class="field__label">
            Текущий пароль
            <span class="field__hint">— для подтверждения смены email</span>
          </span>
          <UiInput
            v-model="currentPasswordForEmail"
            type="password"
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
          <span class="field__label">Текущий пароль</span>
          <UiInput
            v-model="currentPassword"
            type="password"
            :error="currentPasswordError"
          />
        </label>
        <label class="field">
          <span class="field__label">Новый пароль</span>
          <UiInput
            v-model="newPassword"
            type="password"
            placeholder="Минимум 8 символов"
            :error="newPasswordError"
          />
        </label>
        <label class="field">
          <span class="field__label">Повторите новый пароль</span>
          <UiInput
            v-model="newPassword2"
            type="password"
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
          <UiInput v-model="deletePassword" type="password" placeholder="Для подтверждения" />
        </label>
        <label class="field">
          <span class="field__label">Введите DELETE для подтверждения</span>
          <UiInput
            v-model="deleteConfirm"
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