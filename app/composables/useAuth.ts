export interface AuthUser {
  id: string
  email: string | null
  name: string | null
  phone: string | null
  isMainAdmin: boolean
  mustChangePassword?: boolean
  roles: Array<{ siteId: string; siteSlug: string; siteName: string; role: string }>
}

export interface LoginResult {
  mfaRequired: boolean
  mfaSetupRequired?: boolean
  mustChangePassword?: boolean
}

export interface MfaStatus {
  pending: boolean
  methods?: { totp: boolean; passkey: boolean }
  user?: { email: string | null; name: string | null }
}

/**
 * Унифицированная ошибка авторизации. Все сообщения — на русском,
 * готовы к показу пользователю.
 */
function normalizeAuthError(e: any): Error {
  const statusCode = e?.statusCode || e?.data?.statusCode || 500
  const raw = e?.data?.message || e?.message || ''

  if (statusCode === 401) {
    return Object.assign(
      new Error('Неверные учётные данные. Проверьте email и пароль.'),
      { statusCode: 401 },
    )
  }
  if (statusCode === 403) {
    return Object.assign(
      new Error(raw || 'Аккаунт отключён'),
      { statusCode: 403 },
    )
  }
  if (statusCode === 423) {
    return Object.assign(
      new Error(raw || 'Аккаунт временно заблокирован. Попробуйте позже.'),
      { statusCode: 423 },
    )
  }
  if (statusCode === 429) {
    return Object.assign(
      new Error('Слишком много попыток. Попробуйте через минуту.'),
      { statusCode: 429 },
    )
  }
  return Object.assign(
    new Error(raw || 'Что-то пошло не так. Попробуйте ещё раз.'),
    { statusCode },
  )
}

export function useAuth() {
  const user = useState<AuthUser | null>('auth.user', () => null)

  async function fetchUser() {
    try {
      const fetcher = import.meta.server ? useRequestFetch() : $fetch
      user.value = await fetcher<AuthUser>('/api/auth/me')
    } catch {
      user.value = null
    }
  }

  async function login(email: string, password: string): Promise<LoginResult> {
    try {
      const result = await $fetch<LoginResult>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      if (!result.mfaRequired) {
        await fetchUser()
      }
      return result
    } catch (e) {
      throw normalizeAuthError(e)
    }
  }

  async function verifyMfa(code: string): Promise<{ usedRecovery: boolean }> {
    try {
      const res = await $fetch<{ usedRecovery: boolean }>('/api/auth/mfa/verify', {
        method: 'POST',
        body: { code },
      })
      await fetchUser()
      return res
    } catch (e) {
      throw normalizeAuthError(e)
    }
  }

  async function getMfaStatus(): Promise<MfaStatus> {
    try {
      return await $fetch<MfaStatus>('/api/auth/mfa/status')
    } catch {
      return { pending: false }
    }
  }

  async function logout() {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // Игнорируем — сессию всё равно удаляем локально
    } finally {
      user.value = null
      await navigateTo('/')
    }
  }

  return { user, fetchUser, login, verifyMfa, getMfaStatus, logout }
}