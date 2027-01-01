// app/utils/validators.ts
// Единые валидаторы форм — используются и в клиентских composables,
// и в компонентах напрямую.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[+\d][\d\s\-()]{6,19}$/

export function validateEmail(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Введите email'
  if (!EMAIL_RE.test(trimmed)) return 'Некорректный email'
  return null
}

export function validatePhone(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null // телефон опционален
  if (!PHONE_RE.test(trimmed)) return 'Некорректный телефон'
  return null
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Введите пароль'
  if (value.length < 8) return 'Пароль должен быть не короче 8 символов'
  return null
}

export function validatePasswordMatch(
  password: string,
  password2: string,
): string | null {
  if (password !== password2) return 'Пароли не совпадают'
  return null
}

/** Пары "получить строку из реактивного рефа / вернуть ошибку" — сахар. */
export function setIfError(
  setter: (v: string) => void,
  value: string | null,
): boolean {
  setter(value || '')
  return !!value
}