/**
 * Единая политика паролей.
 *  - Длина 8..128
 *  - Не из списка ~400 распространённых паролей (полный список top-1000
 *    покрывается HIBP-проверкой на сервере — см. server/utils/password-hibp.ts)
 *  - Если пароль короче 12 символов — минимум 3 класса из 4
 *    (строчные, прописные, цифры, спецсимволы)
 *  - Пароли ≥ 12 символов классов не требуют (NIST SP 800-63B)
 */

const COMMON_PASSWORDS = new Set([
  // Топ-100 классических
  'password', 'password1', 'password12', 'password123', 'password1234',
  'passw0rd', 'p@ssword', 'p@ssw0rd', 'p@ss', 'pass', 'pass123',
  '123456', '1234567', '12345678', '123456789', '1234567890',
  '12345', '1234', '123', '111111', '000000', '00000000', '11111111',
  'qwerty', 'qwerty12', 'qwerty123', 'qwerty1234', 'qwertyuiop',
  'qwertyui', 'asdfghjkl', 'asdfasdf', 'asdf1234', 'zxcvbnm',
  'abc123', 'abc12345', 'abcdef', 'abcdefg',
  'qwe123', 'qweasdzxc', 'qazwsx', 'qazwsxedc', 'qazwsx123',
  '1q2w3e4r', '1q2w3e4r5t', '1qaz2wsx', '1q2w3e', 'q1w2e3r4', 'q1w2e3',
  'zaq12wsx', 'qwer1234', 'qweqwe',
  // Имена/слова
  'monkey', 'dragon', 'letmein', 'letmein123', 'welcome', 'welcome1',
  'welcome123', 'shadow', 'sunshine', 'princess', 'football', 'baseball',
  'superman', 'batman', 'spiderman', 'hello', 'hello123', 'hello1234',
  'charlie', 'michael', 'jennifer', 'jessica', 'jordan', 'maggie',
  'iloveyou', 'trustno1', 'whatever', 'freedom', 'ninja', 'master',
  'admin', 'admin123', 'administrator', 'root', 'toor', 'changeme',
  'login', 'secret', 'test', 'test123', 'user', 'user123', 'guest',
  'default', 'system', 'manager', 'owner', 'demo',
  // Утечки/известные
  'starwars', 'pokemon', 'harrypotter', 'minecraft', 'fortnite',
  'linkedin', 'facebook', 'google', 'amazon', 'netflix', 'spotify',
  'samsung', 'apple', 'microsoft', 'windows', 'android', 'iphone',
  // Прочее
  '123123', '121212', '131313', '112233', '102030', '123321',
  '654321', '666666', '696969', '888888', '987654321', '987654',
  '789456123', '456789', '123098', '123qwe', 'qwe123qwe',
  '2020', '2021', '2022', '2023', '2024', '2025', '2026',
  'qwerty2020', 'qwerty2021', 'qwerty2022', 'qwerty2023', 'qwerty2024',
  'password2020', 'password2021', 'password2022', 'password2023', 'password2024',
  '1q2w3e4r5t6y7u8i9o0p', 'zaq1xsw2cde3', 'qaz123', 'qazwsx12',
  'zaq12wsx3', 'xsw23edc', 'cde34rfv', 'rfv45tgb', 'tgb56yhn',
  'police', 'fire', 'love', 'loveme', 'forever', 'rockstar',
])

const MIN_LENGTH = 8
const MAX_LENGTH = 128
const LONG_PASSWORD_BYPASS_COMPLEXITY = 12

export function validatePassword(password: string): string | null {
  if (password.length < MIN_LENGTH) {
    return `Пароль должен быть не короче ${MIN_LENGTH} символов`
  }
  if (password.length > MAX_LENGTH) {
    return `Пароль слишком длинный (максимум ${MAX_LENGTH} символов)`
  }

  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    return 'Этот пароль слишком распространён. Выберите более сложный.'
  }

  if (password.length < LONG_PASSWORD_BYPASS_COMPLEXITY) {
    const classes = [
      /[a-z]/.test(password),
      /[A-Z]/.test(password),
      /\d/.test(password),
      /[^A-Za-z0-9\s]/.test(password),
    ].filter(Boolean).length

    if (classes < 3) {
      return 'Пароль должен содержать минимум 3 из: строчных, прописных, цифр, спецсимволов'
    }
  }

  return null
}

/** Удобно для UI: возвращает оценку 0..4 (0 — невалиден, 4 — отличный). */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0
  if (validatePassword(password)) return 0
  if (password.length >= 16) return 4
  if (password.length >= 12) return 3
  const classes = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9\s]/.test(password),
  ].filter(Boolean).length
  if (classes === 4) return 3
  if (password.length >= 10) return 2
  return 1
}