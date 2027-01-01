<script setup lang="ts">
const route = useRoute()
const { data: profile, refresh: refreshProfile } = await useFetch<any>('/api/account/profile')
const { data: passkeys, refresh: refreshPasskeys } = await useFetch<any[]>('/api/account/passkeys')

/* 🆕 Баннер: попал сюда по редиректу из /admin (требуется настроить MFA) */
const mfaRequired = computed(() => route.query.mfaRequired === '1')

/* 🆕 Куда вернуться после настройки MFA (пробрасывается из middleware/admin) */
const returnTo = computed(() => {
  const v = route.query.return_to
  if (typeof v === 'string' && v.startsWith('/')) return v
  return null
})

/* ─── TOTP ────────────────────────────────────────────────── */
const totpSetup = ref<{ secret: string; qr: string; otpauthUrl: string } | null>(null)
const totpCode = ref('')
const totpLoading = ref(false)
const totpError = ref('')

const totpEnabled = computed(() => profile.value?.hasTotp ?? false)

const showDisable = ref(false)
const disableCode = ref('')

async function setupTotp() {
  totpError.value = ''
  totpLoading.value = true
  try {
    totpSetup.value = await $fetch<any>('/api/account/totp/setup', { method: 'POST' })
  } catch (e: any) {
    totpError.value = e?.data?.message || 'Ошибка инициализации'
  } finally {
    totpLoading.value = false
  }
}

async function enableTotp() {
  totpError.value = ''
  if (!totpCode.value) { totpError.value = 'Введите код'; return }
  totpLoading.value = true
  try {
    await $fetch('/api/account/totp/enable', { method: 'POST', body: { code: totpCode.value } })
    totpSetup.value = null
    totpCode.value = ''
    await refreshProfile()
  } catch (e: any) {
    totpError.value = e?.data?.message || 'Неверный код'
  } finally {
    totpLoading.value = false
  }
}

async function disableTotp() {
  totpError.value = ''
  totpLoading.value = true
  try {
    await $fetch('/api/account/totp/disable', { method: 'POST', body: { code: disableCode.value } })
    showDisable.value = false
    disableCode.value = ''
    await refreshProfile()
  } catch (e: any) {
    totpError.value = e?.data?.message || 'Неверный код'
  } finally {
    totpLoading.value = false
  }
}

/* ─── Recovery codes ──────────────────────────────────────── */
const recoveryCodes = ref<string[] | null>(null)
const recoveryShowForm = ref(false)
const recoveryCode = ref('')
const recoveryLoading = ref(false)
const recoveryError = ref('')

async function generateRecovery() {
  recoveryError.value = ''
  if (!recoveryCode.value) { recoveryError.value = 'Введите текущий TOTP-код'; return }
  recoveryLoading.value = true
  try {
    const res = await $fetch<{ codes: string[] }>('/api/account/totp/recovery-codes', {
      method: 'POST',
      body: { code: recoveryCode.value },
    })
    recoveryCodes.value = res.codes
    recoveryShowForm.value = false
    recoveryCode.value = ''
  } catch (e: any) {
    recoveryError.value = e?.data?.message || 'Неверный код'
  } finally {
    recoveryLoading.value = false
  }
}

/* ─── Passkeys ────────────────────────────────────────────── */
const passkeyName = ref('')
const passkeyLoading = ref(false)
const passkeyError = ref('')

async function addPasskey() {
  passkeyError.value = ''
  passkeyLoading.value = true
  try {
    const { startRegistration } = await import('@simplewebauthn/browser')
    const options = await $fetch<any>('/api/account/passkeys/register-options', { method: 'POST' })
    const response = await startRegistration(options)
    await $fetch('/api/account/passkeys/register-verify', {
      method: 'POST',
      body: { response, name: passkeyName.value || 'Passkey' },
    })
    passkeyName.value = ''
    await refreshPasskeys()
  } catch (e: any) {
    passkeyError.value = e?.message || 'Не удалось добавить passkey'
  } finally {
    passkeyLoading.value = false
  }
}

async function removePasskey(id: string) {
  if (!confirm('Удалить passkey?')) return
  await $fetch(`/api/account/passkeys/${id}`, { method: 'DELETE' })
  await refreshPasskeys()
}

/* 🆕 После включения TOTP, если был редирект с mfaRequired — возвращаемся */
watch(totpEnabled, async (enabled) => {
  if (enabled && mfaRequired.value && returnTo.value) {
    await navigateTo(returnTo.value)
  }
})
</script>

<template>
  <div class="security">
    <!-- 🆕 Баннер: MFA требуется для админ-панели -->
    <div v-if="mfaRequired && !totpEnabled" class="mfa-banner">
      <div class="mfa-banner__icon">🔒</div>
      <div class="mfa-banner__body">
        <div class="mfa-banner__title">Требуется двухфакторная аутентификация</div>
        <div class="mfa-banner__text">
          Для доступа к админ-панели необходимо включить TOTP. Настройте
          его прямо сейчас — это займёт меньше минуты.
        </div>
      </div>
    </div>

    <!-- TOTP -->
    <section class="card" :class="{ 'card--highlight': mfaRequired && !totpEnabled }">
      <div class="card__head">
        <div>
          <h3 class="card__title">Двухфакторная аутентификация (TOTP)</h3>
          <p class="card__hint">
            Вход по коду из приложения-аутентификатора (Google Authenticator,
            1Password, Authy и т.п.).
          </p>
        </div>
        <span class="status" :class="totpEnabled ? 'status--on' : 'status--off'">
          {{ totpEnabled ? 'Включено' : 'Отключено' }}
        </span>
      </div>

      <div v-if="!totpEnabled && !totpSetup" class="card__body">
        <UiButton :loading="totpLoading" @click="setupTotp">Настроить TOTP</UiButton>
      </div>

      <div v-else-if="totpSetup" class="totp-setup">
        <p class="totp-setup__lead">
          Отсканируйте QR-код в приложении-аутентификаторе, затем введите 6-значный код.
        </p>
        <div class="totp-setup__qr">
          <img :src="totpSetup.qr" alt="TOTP QR" />
        </div>
        <div class="totp-setup__secret">
          <span class="totp-setup__secret-label">Секрет (если QR не работает):</span>
          <code>{{ totpSetup.secret }}</code>
        </div>
        <form class="totp-setup__form" @submit.prevent="enableTotp">
          <UiInput v-model="totpCode" placeholder="6 цифр" />
          <UiButton type="submit" :loading="totpLoading">Подтвердить</UiButton>
        </form>
        <p v-if="totpError" class="err">{{ totpError }}</p>
      </div>

      <div v-else-if="totpEnabled" class="card__body">
        <p class="card__hint" style="margin-bottom: var(--space-3)">
          TOTP включён. Для отключения введите текущий код.
        </p>
        <div v-if="!showDisable">
          <UiButton variant="danger" @click="showDisable = true">Отключить TOTP</UiButton>
        </div>
        <form v-else class="totp-setup__form" @submit.prevent="disableTotp">
          <UiInput v-model="disableCode" placeholder="6 цифр" />
          <UiButton type="submit" variant="danger" :loading="totpLoading">Отключить</UiButton>
          <UiButton variant="ghost" @click="showDisable = false">Отмена</UiButton>
        </form>
        <p v-if="totpError" class="err">{{ totpError }}</p>
      </div>
    </section>

    <!-- Recovery codes -->
    <section v-if="totpEnabled" class="card">
      <div class="card__head">
        <div>
          <h3 class="card__title">Резервные коды</h3>
          <p class="card__hint">
            Одноразовые коды на случай потери телефона. Каждый код работает один раз.
            Храните их в надёжном месте.
          </p>
        </div>
      </div>

      <div v-if="recoveryCodes" class="recovery-codes">
        <p class="recovery-codes__warning">
          ⚠️ Сохраните коды — они показываются только один раз.
        </p>
        <ul class="recovery-codes__list">
          <li v-for="(c, i) in recoveryCodes" :key="i"><code>{{ c }}</code></li>
        </ul>
        <UiButton @click="recoveryCodes = null">Готово</UiButton>
      </div>

      <div v-else-if="!recoveryShowForm">
        <UiButton @click="recoveryShowForm = true">Сгенерировать резервные коды</UiButton>
      </div>

      <form v-else class="totp-setup__form" @submit.prevent="generateRecovery">
        <UiInput v-model="recoveryCode" placeholder="Текущий TOTP-код" />
        <UiButton type="submit" :loading="recoveryLoading">Сгенерировать</UiButton>
        <UiButton variant="ghost" @click="recoveryShowForm = false">Отмена</UiButton>
        <p v-if="recoveryError" class="err">{{ recoveryError }}</p>
      </form>
    </section>

    <!-- Passkeys -->
    <section class="card">
      <div class="card__head">
        <div>
          <h3 class="card__title">Passkeys</h3>
          <p class="card__hint">
            Вход без пароля по отпечатку пальца, Face ID или аппаратному ключу.
          </p>
        </div>
        <span class="status" :class="(passkeys?.length || 0) > 0 ? 'status--on' : 'status--off'">
          {{ passkeys?.length || 0 }} шт.
        </span>
      </div>

      <div class="card__body">
        <ul v-if="passkeys?.length" class="passkey-list">
          <li v-for="p in passkeys" :key="p.id" class="passkey-item">
            <div class="passkey-item__info">
              <div class="passkey-item__name">{{ p.name || 'Passkey' }}</div>
              <div class="passkey-item__meta">
                Добавлен: {{ new Date(p.createdAt).toLocaleDateString('ru-RU') }}
                <span v-if="p.lastUsedAt">
                  · Использован: {{ new Date(p.lastUsedAt).toLocaleDateString('ru-RU') }}
                </span>
              </div>
            </div>
            <UiButton variant="danger" size="sm" @click="removePasskey(p.id)">Удалить</UiButton>
          </li>
        </ul>

        <form class="passkey-add" @submit.prevent="addPasskey">
          <UiInput v-model="passkeyName" placeholder="Название (например, MacBook)" />
          <UiButton type="submit" :loading="passkeyLoading">Добавить passkey</UiButton>
        </form>

        <p v-if="passkeyError" class="err">{{ passkeyError }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped lang="scss">
.security { display: flex; flex-direction: column; gap: var(--space-6); }

/* 🆕 Баннер */
.mfa-banner {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4);
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid var(--color-error-500);
  border-radius: var(--radius-lg);
  animation: pulse-in 0.4s ease-out;

  &__icon {
    font-size: 24px;
    flex-shrink: 0;
    line-height: 1;
  }

  &__body { flex: 1; min-width: 0; }

  &__title {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    color: var(--color-error-500);
    margin-bottom: var(--space-1);
  }

  &__text {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    line-height: var(--font-line-normal);
  }
}

@keyframes pulse-in {
  from {
    opacity: 0;
    transform: translateY(-8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card {
  padding: var(--space-6);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-lg);
  transition: border-color 0.3s ease, box-shadow 0.3s ease;

  &--highlight {
    border-color: var(--color-error-500);
    box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.15);
  }

  &__head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--space-4);
    margin-bottom: var(--space-4);
  }
  &__title { font-size: var(--font-size-md); font-weight: var(--font-weight-semibold); margin: 0 0 var(--space-1); }
  &__hint { color: var(--color-text-secondary); font-size: var(--font-size-sm); line-height: var(--font-line-normal); max-width: 500px; }
}

.status {
  flex-shrink: 0;
  padding: 2px 10px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  border-radius: var(--radius-full);
  &--on { background: var(--color-primary-100); color: var(--color-primary-500); }
  &--off { background: var(--color-bg-muted); color: var(--color-text-muted); }
}

.totp-setup {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  &__lead { color: var(--color-text-secondary); font-size: var(--font-size-sm); }
  &__qr {
    display: flex; justify-content: center; padding: var(--space-4);
    background: var(--color-bg-base); border-radius: var(--radius-md); max-width: 280px;
    img { display: block; }
  }
  &__secret {
    display: flex; flex-direction: column; gap: var(--space-1);
    code { padding: var(--space-2); background: var(--color-bg-muted); border-radius: var(--radius-sm); font-family: var(--font-family-mono); font-size: var(--font-size-sm); word-break: break-all; color: var(--color-primary-500); }
  }
  &__secret-label { font-size: var(--font-size-xs); color: var(--color-text-muted); }
  &__form {
    display: flex; gap: var(--space-2); align-items: center; max-width: 360px; flex-wrap: wrap;
    input { flex: 1; }
  }
}

.recovery-codes {
  &__warning { color: var(--color-error-500); font-size: var(--font-size-sm); margin-bottom: var(--space-3); }
  &__list {
    list-style: none; padding: var(--space-4);
    background: var(--color-bg-base); border-radius: var(--radius-md);
    display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--space-2);
    margin-bottom: var(--space-4);

    code {
      display: block; padding: var(--space-2); background: var(--color-bg-muted);
      border-radius: var(--radius-sm); font-family: var(--font-family-mono);
      font-size: var(--font-size-sm); text-align: center; color: var(--color-primary-500);
    }
  }
}

.passkey-list { list-style: none; padding: 0; margin: 0 0 var(--space-4); display: flex; flex-direction: column; gap: var(--space-2); }
.passkey-item {
  display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
  padding: var(--space-3); background: var(--color-bg-muted); border-radius: var(--radius-md);
  &__name { font-size: var(--font-size-sm); font-weight: var(--font-weight-medium); }
  &__meta { font-size: var(--font-size-xs); color: var(--color-text-muted); margin-top: 2px; }
}
.passkey-add { display: flex; gap: var(--space-2); max-width: 460px; input { flex: 1; } }
.err { color: var(--color-error-500); font-size: var(--font-size-sm); margin-top: var(--space-2); }
</style>