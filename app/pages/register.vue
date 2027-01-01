<script setup lang="ts">
definePageMeta({ middleware: 'guest' })

const route = useRoute()
const { fetchUser } = useAuth()

const returnTo = computed(() => {
  const v = route.query.return_to
  if (typeof v === 'string' && v.startsWith('/')) return v
  return '/'
})

const name = ref('')
const email = ref('')
const phone = ref('')
const password = ref('')
const password2 = ref('')

const error = ref('')
const emailError = ref('')
const phoneError = ref('')
const passwordError = ref('')
const password2Error = ref('')
const loading = ref(false)

function validate(): boolean {
  emailError.value = ''
  phoneError.value = ''
  passwordError.value = ''
  password2Error.value = ''

  let ok = true

  if (!email.value.trim()) {
    emailError.value = 'Введите email'
    ok = false
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
    emailError.value = 'Некорректный email'
    ok = false
  }

  if (phone.value.trim() && !/^[+\d][\d\s\-()]{6,19}$/.test(phone.value.trim())) {
    phoneError.value = 'Некорректный телефон'
    ok = false
  }

 if (!password.value) {
  passwordError.value = 'Введите пароль'
  ok = false
} else {
  const err = validatePassword(password.value)
  if (err) {
    passwordError.value = err
    ok = false
  }
}

  if (password.value !== password2.value) {
    password2Error.value = 'Пароли не совпадают'
    ok = false
  }

  return ok
}

async function onSubmit() {
  error.value = ''
  if (!validate()) return

  loading.value = true
  try {
    await $fetch('/api/auth/register', {
      method: 'POST',
      body: {
        email: email.value.trim(),
        name: name.value.trim(),
        phone: phone.value.trim(),
        password: password.value,
      },
    })
    await fetchUser()
    await navigateTo(returnTo.value)
  } catch (e: any) {
    const code = e?.statusCode || e?.data?.statusCode
    const msg = e?.data?.message || e?.message || ''

    if (code === 400 && msg.toLowerCase().includes('email')) {
      emailError.value = 'Этот email уже зарегистрирован'
    } else if (code === 400) {
      error.value = msg || 'Некорректные данные'
    } else if (code === 403) {
      error.value = 'Регистрация отключена администратором'
    } else if (code === 429) {
      error.value = 'Слишком много попыток регистрации. Попробуйте позже.'
    } else {
      error.value = msg || 'Не удалось зарегистрироваться. Попробуйте ещё раз.'
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="register">
    <div class="register__card">
      <h1>Регистрация</h1>
      <p class="register__note">
        После регистрации попросите администратора выдать вам роли на сайтах.
      </p>

      <form class="register__form" @submit.prevent="onSubmit" novalidate>
        <UiInput v-model="name" placeholder="Имя" />
        <UiInput v-model="email" type="email" placeholder="Email" :error="emailError" />
        <UiInput v-model="phone" placeholder="Телефон (необязательно)" :error="phoneError" />
        <UiInput
          v-model="password"
          type="password"
          placeholder="Пароль (минимум 8 символов)"
          :error="passwordError"
        />
        <UiInput
          v-model="password2"
          type="password"
          placeholder="Повторите пароль"
          :error="password2Error"
        />
        <div v-if="password" class="strength" :data-level="passwordStrength(password)">
  <div class="strength__bar"><div class="strength__fill" /></div>
  <span class="strength__label">
    {{ ['Слишком слабый', 'Слабый', 'Средний', 'Хороший', 'Отличный'][passwordStrength(password)] }}
  </span>
</div>

        <p v-if="error" class="register__error">{{ error }}</p>

        <UiButton type="submit" :loading="loading" block>Зарегистрироваться</UiButton>
      </form>

      <p class="register__link">
        Уже есть аккаунт?
        <NuxtLink
          :to="{
            path: '/login',
            query: route.query.return_to
              ? { return_to: String(route.query.return_to) }
              : {},
          }"
        >
          Войти
        </NuxtLink>
      </p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.register {
  display: flex;
  justify-content: center;
  padding: var(--space-8) 0;

  &__card {
    width: 100%;
    max-width: 420px;
    padding: var(--space-8);
    background: linear-gradient(180deg, var(--color-bg-subtle), var(--color-bg-base));
    border: 1px solid var(--color-border-default);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-md);
  }

  h1 {
    text-align: center;
    margin-bottom: var(--space-2);
  }

  &__note {
    text-align: center;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-bottom: var(--space-6);
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  &__error {
    padding: var(--space-2) var(--space-3);
    background: rgba(239, 68, 68, 0.1);
    border-radius: var(--radius-md);
    color: var(--color-error-500);
    font-size: var(--font-size-sm);
    line-height: var(--font-line-normal);
  }

  &__link {
    text-align: center;
    color: var(--color-text-secondary);
    font-size: var(--font-size-sm);
    margin-top: var(--space-4);

    a {
      color: var(--color-primary-500);
      &:hover { color: var(--color-primary-700); }
    }
  }
}
.strength {
  display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--color-text-muted);
  &__bar { flex: 1; height: 4px; background: var(--color-bg-muted); border-radius: 2px; overflow: hidden; }
  &__fill { height: 100%; width: 0; transition: width 200ms, background 200ms; background: var(--color-error-500); }
  &[data-level='1'] .strength__fill { width: 25%; background: var(--color-error-500); }
  &[data-level='2'] .strength__fill { width: 50%; background: #eab308; }
  &[data-level='3'] .strength__fill { width: 75%; background: var(--color-primary-500); }
  &[data-level='4'] .strength__fill { width: 100%; background: var(--color-primary-500); }
}
</style>