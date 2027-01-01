// server/utils/downloads.ts
// Версия: с hasAnyRole, isLoggedInNoAccess, AuthAccessNotice.vue,
// no-access.vue, middleware/guest.ts, правильными /api/oidc/* путями
// и OIDC RP-Initiated Logout.

export interface DownloadFile {
  title: string
  description: string
  language: string
  path: string
  content: string
}

// ─── composables/useAuth.ts ────────────────────────────────────
const USE_AUTH_TS = `export interface SiteAuthUser {
  id: string
  email: string | null
  name: string | null
  roles: string[]
}

export function useAuth() {
  const user = useState<SiteAuthUser | null>('auth.user', () => null)
  const fetcher = import.meta.server ? useRequestFetch() : $fetch

  async function fetchUser() {
    try {
      user.value = await fetcher<SiteAuthUser>('/api/auth/me')
    } catch {
      user.value = null
    }
  }

  function login(returnTo?: string) {
    const target =
      returnTo ||
      (import.meta.client
        ? window.location.pathname + window.location.search
        : '/')
    navigateTo(
      '/api/auth/login?return_to=' + encodeURIComponent(target),
      { external: true },
    )
  }

  /**
   * Полный OIDC-логаут (RP-Initiated Logout):
   *  1) клиентский /api/auth/logout чистит свои cookie
   *  2) редирект на auth-сервер /api/oidc/end_session (сбрасывает SSO-сессию)
   *  3) auth-сервер возвращает обратно на siteUrl
   */
  function logout() {
    navigateTo('/api/auth/logout', { external: true })
  }

  function hasRole(role: string): boolean {
    return user.value?.roles?.includes(role) ?? false
  }

  function hasAnyRole(): boolean {
    return (user.value?.roles?.length ?? 0) > 0
  }

  /** Залогинен, но роли на этом сайте нет — показываем «обратитесь к админу». */
  const isLoggedInNoAccess = computed(
    () => !!user.value && (user.value.roles?.length ?? 0) === 0,
  )

  return {
    user,
    fetchUser,
    login,
    logout,
    hasRole,
    hasAnyRole,
    isLoggedInNoAccess,
  }
}`

// ─── server/utils/auth-cookies.ts ──────────────────────────────
const AUTH_COOKIES_TS = `import type { H3Event } from 'h3'

const COOKIE_NAME = 'site_auth_tokens'

export interface AuthTokens {
  accessToken: string
  idToken: string
  refreshToken: string
  expiresAt: number
  user: {
    id: string
    email: string | null
    name: string | null
    roles: string[]
  }
}

export function getAuthTokens(event: H3Event): AuthTokens | null {
  const raw = getCookie(event, COOKIE_NAME)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function setAuthTokens(event: H3Event, tokens: AuthTokens) {
  setCookie(event, COOKIE_NAME, JSON.stringify(tokens), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}

export function clearAuthTokens(event: H3Event) {
  deleteCookie(event, COOKIE_NAME, { path: '/' })
}`

// ─── server/api/auth/login.get.ts ──────────────────────────────
const LOGIN_GET_TS = `import { createHash, randomBytes } from 'node:crypto'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const query = getQuery(event)
  const returnTo = typeof query.return_to === 'string' ? query.return_to : '/'

  const state = randomBytes(16).toString('hex')
  const nonce = randomBytes(16).toString('hex')
  const codeVerifier = randomBytes(32).toString('base64url')
  const codeChallenge = createHash('sha256')
    .update(codeVerifier)
    .digest('base64url')

  const opts = { httpOnly: true, sameSite: 'lax' as const, path: '/', maxAge: 600 }
  setCookie(event, 'oidc_state', state, opts)
  setCookie(event, 'oidc_nonce', nonce, opts)
  setCookie(event, 'oidc_verifier', codeVerifier, opts)
  setCookie(event, 'oidc_return_to', returnTo, opts)

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.oidcClientId,
    redirect_uri: config.public.siteUrl + '/api/auth/callback',
    scope: 'openid profile email roles offline_access',
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  })

  return sendRedirect(
    event,
    config.public.authServerUrl + '/api/oidc/authorize?' + params.toString(),
  )
})`

// ─── server/api/auth/callback.get.ts ───────────────────────────
const CALLBACK_GET_TS = `import { createRemoteJWKSet, jwtVerify } from 'jose'
import { setAuthTokens } from '~~/server/utils/auth-cookies'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const query = getQuery(event)
  const code = query.code as string
  const state = query.state as string

  const storedState = getCookie(event, 'oidc_state')
  const nonce = getCookie(event, 'oidc_nonce')
  const codeVerifier = getCookie(event, 'oidc_verifier')
  const returnTo = getCookie(event, 'oidc_return_to') || '/'

  for (const name of ['oidc_state', 'oidc_nonce', 'oidc_verifier', 'oidc_return_to']) {
    deleteCookie(event, name, { path: '/' })
  }

  if (!code || !state || state !== storedState) {
    throw createError({ statusCode: 400, message: 'Invalid state' })
  }

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: config.public.siteUrl + '/api/auth/callback',
    client_id: config.oidcClientId,
    client_secret: config.oidcClientSecret,
    code_verifier: codeVerifier || '',
  })

  const tokens = await $fetch<any>(config.public.authServerUrl + '/api/oidc/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })

  const jwks = createRemoteJWKSet(
    new URL(config.public.authServerUrl + '/api/oidc/jwks.json'),
  )
  const { payload } = await jwtVerify(tokens.id_token, jwks, {
    issuer: config.public.authServerUrl,
    audience: config.oidcClientId,
  })

  if (payload.nonce !== nonce) {
    throw createError({ statusCode: 400, message: 'Invalid nonce' })
  }

  setAuthTokens(event, {
    accessToken: tokens.access_token,
    idToken: tokens.id_token,
    refreshToken: tokens.refresh_token,
    expiresAt: Date.now() + tokens.expires_in * 1000,
    user: {
      id: payload.sub as string,
      email: (payload.email as string) || null,
      name: (payload.name as string) || null,
      roles: (payload.roles as string[]) || [],
    },
  })

  return sendRedirect(event, returnTo)
})`

// ─── server/api/auth/me.get.ts ─────────────────────────────────
const ME_GET_TS = `import { createRemoteJWKSet, jwtVerify } from 'jose'
import {
  getAuthTokens,
  setAuthTokens,
  clearAuthTokens,
  type AuthTokens,
} from '~~/server/utils/auth-cookies'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  let tokens = getAuthTokens(event)
  if (!tokens) throw createError({ statusCode: 401, message: 'Unauthorized' })

  if (tokens.expiresAt < Date.now() + 60_000) {
    try {
      tokens = await refreshTokens(event, tokens)
    } catch {
      clearAuthTokens(event)
      throw createError({ statusCode: 401, message: 'Refresh failed' })
    }
  }

  return tokens.user
})

async function refreshTokens(
  event: any,
  current: AuthTokens,
): Promise<AuthTokens> {
  const config = useRuntimeConfig(event)
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: current.refreshToken,
    client_id: config.oidcClientId,
    client_secret: config.oidcClientSecret,
  })

  const response = await $fetch<any>(
    config.public.authServerUrl + '/api/oidc/token',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    },
  )

  const jwks = createRemoteJWKSet(
    new URL(config.public.authServerUrl + '/api/oidc/jwks.json'),
  )
  const { payload } = await jwtVerify(response.id_token, jwks, {
    issuer: config.public.authServerUrl,
    audience: config.oidcClientId,
  })

  const next: AuthTokens = {
    accessToken: response.access_token,
    idToken: response.id_token,
    refreshToken: response.refresh_token,
    expiresAt: Date.now() + response.expires_in * 1000,
    user: {
      id: payload.sub as string,
      email: (payload.email as string) || null,
      name: (payload.name as string) || null,
      roles: (payload.roles as string[]) || [],
    },
  }

  setAuthTokens(event, next)
  return next
}`

// ─── server/api/auth/logout.get.ts ─────────────────────────────
const LOGOUT_GET_TS = `import { clearAuthTokens } from '~~/server/utils/auth-cookies'

/**
 * Полный OIDC-логаут (RP-Initiated Logout):
 *  - чистим свои cookie
 *  - редиректим на auth-сервер /api/oidc/end_session
 *  - auth-сервер сбрасывает SSO-сессию и возвращает на главную сайта
 */
export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  clearAuthTokens(event)

  const params = new URLSearchParams({
    post_logout_redirect_uri: config.public.siteUrl,
  })

  return sendRedirect(
    event,
    config.public.authServerUrl + '/api/oidc/end_session?' + params.toString(),
  )
})`

// ─── middleware/auth.ts ────────────────────────────────────────
const MIDDLEWARE_AUTH_TS = `export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser } = useAuth()
  if (!user.value) await fetchUser()
  if (!user.value) {
    return navigateTo(
      '/api/auth/login?return_to=' + encodeURIComponent(to.fullPath),
      { external: true },
    )
  }
})`

// ─── middleware/manager.ts ─────────────────────────────────────
const MIDDLEWARE_MANAGER_TS = `export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser, hasRole, hasAnyRole } = useAuth()
  if (!user.value) await fetchUser()

  if (!user.value) {
    return navigateTo(
      '/api/auth/login?return_to=' + encodeURIComponent(to.fullPath),
      { external: true },
    )
  }

  // Залогинен, но ролей нет вообще — на страницу "обратитесь к администрации"
  if (!hasAnyRole()) {
    return navigateTo('/no-access')
  }

  // Роль есть, но не подходящая — домой
  if (!hasRole('MANAGER') && !hasRole('ADMIN')) {
    return navigateTo('/')
  }
})`

// ─── middleware/guest.ts ───────────────────────────────────────
const MIDDLEWARE_GUEST_TS = `/**
 * Пропускает только неавторизованных.
 * Залогиненного — редиректит на return_to или на /.
 *
 * Используй: definePageMeta({ middleware: 'guest' })
 * на страницах /login, /register и т.п.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const { user, fetchUser } = useAuth()
  if (!user.value) await fetchUser()

  if (user.value) {
    const rt = to.query.return_to
    const target =
      typeof rt === 'string' && rt.startsWith('/') ? rt : '/'
    return navigateTo(target)
  }
})`

// ─── components/AuthUserMenu.vue ───────────────────────────────
const AUTH_USER_MENU_VUE = `<template>
  <div class="auth-menu" ref="rootRef">
    <button
      v-if="user"
      class="auth-menu__trigger"
      type="button"
      @click="open = !open"
    >
      <span class="auth-menu__avatar">{{ initials }}</span>
      <span class="auth-menu__name">{{ user.name || user.email }}</span>
      <svg
        class="auth-menu__chevron"
        :class="{ 'auth-menu__chevron--open': open }"
        width="12" height="12" viewBox="0 0 12 12" fill="none"
      >
        <path
          d="M3 4.5L6 7.5L9 4.5"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
        />
      </svg>
    </button>
    <a v-else :href="loginUrl" class="auth-menu__login">Войти</a>

    <div v-if="open && user" class="auth-menu__dropdown">
      <div class="auth-menu__header">
        <div class="auth-menu__header-name">{{ user.name || 'Без имени' }}</div>
        <div class="auth-menu__header-email">{{ user.email }}</div>
      </div>
      <div v-if="user.roles?.length" class="auth-menu__roles">
        <span v-for="role in user.roles" :key="role" class="auth-menu__role">
          {{ role }}
        </span>
      </div>
      <div class="auth-menu__divider" />
      <a :href="settingsUrl('profile')" class="auth-menu__item">Профиль</a>
      <a :href="settingsUrl('security')" class="auth-menu__item">Безопасность</a>
      <div class="auth-menu__divider" />
      <button
        class="auth-menu__item auth-menu__item--danger"
        type="button"
        @click="onLogout"
      >
        Выйти
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const { user, logout } = useAuth()
const config = useRuntimeConfig()

const open = ref(false)
const rootRef = ref<HTMLElement | null>(null)

const initials = computed(() => {
  const source = user.value?.name || user.value?.email || ''
  if (!source) return '?'
  const parts = source.split(/[\\s@._-]+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return source.slice(0, 2).toUpperCase()
})

const loginUrl = computed(() => {
  const returnTo = import.meta.client
    ? window.location.pathname + window.location.search
    : '/'
  return \`/api/auth/login?return_to=\${encodeURIComponent(returnTo)}\`
})

function settingsUrl(page: 'profile' | 'security') {
  return \`\${config.public.authServerUrl}/settings/\${page}\`
}

function onLogout() {
  open.value = false
  logout()
}

function onOutside(e: MouseEvent) {
  if (!open.value) return
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    open.value = false
  }
}
function onEsc(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}
onMounted(() => {
  document.addEventListener('click', onOutside)
  document.addEventListener('keydown', onEsc)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onOutside)
  document.removeEventListener('keydown', onEsc)
})
</script>

<style scoped>
.auth-menu { position: relative; display: inline-block; font-family: system-ui, -apple-system, sans-serif; }
.auth-menu__trigger { display: inline-flex; align-items: center; gap: 8px; padding: 6px 10px 6px 6px; background: #1e1e23; border: 1px solid #27272a; border-radius: 9999px; color: #fafafa; font-size: 13px; font-weight: 500; cursor: pointer; transition: background .15s, border-color .15s; }
.auth-menu__trigger:hover { background: #242429; border-color: #3f3f46; }
.auth-menu__avatar { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; background: rgba(0, 220, 130, .12); color: #00dc82; border-radius: 50%; font-size: 11px; font-weight: 600; flex-shrink: 0; }
.auth-menu__name { max-width: 140px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.auth-menu__chevron { color: #71717a; transition: transform .15s; }
.auth-menu__chevron--open { transform: rotate(180deg); }
.auth-menu__login { display: inline-flex; align-items: center; padding: 6px 16px; background: #00dc82; color: #09090b; border-radius: 8px; font-size: 13px; font-weight: 500; text-decoration: none; transition: background .15s; }
.auth-menu__login:hover { background: #00b36b; }
.auth-menu__dropdown { position: absolute; top: calc(100% + 8px); right: 0; min-width: 240px; padding: 6px; background: #18181b; border: 1px solid #27272a; border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,.6); z-index: 1000; }
.auth-menu__header { padding: 10px 12px; }
.auth-menu__header-name { font-size: 14px; font-weight: 600; color: #fafafa; }
.auth-menu__header-email { font-size: 12px; color: #a1a1aa; margin-top: 2px; }
.auth-menu__roles { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 12px 10px; }
.auth-menu__role { padding: 2px 8px; background: rgba(0, 220, 130, .12); color: #00dc82; border-radius: 9999px; font-size: 11px; font-weight: 500; }
.auth-menu__divider { height: 1px; margin: 4px 0; background: #27272a; }
.auth-menu__item { display: block; width: 100%; padding: 8px 12px; background: transparent; border: none; border-radius: 6px; color: #a1a1aa; font-size: 13px; text-align: left; text-decoration: none; cursor: pointer; transition: background .15s, color .15s; }
.auth-menu__item:hover { background: #27272a; color: #fafafa; }
.auth-menu__item--danger:hover { color: #ef4444; }
</style>`

// ─── components/AuthAccessNotice.vue ───────────────────────────
const AUTH_ACCESS_NOTICE_VUE = `<template>
  <div class="access-notice">
    <div class="access-notice__icon">!</div>
    <div class="access-notice__body">
      <div class="access-notice__title">Нет доступа к этому сайту</div>
      <div class="access-notice__text">
        Вы вошли как <strong>{{ user?.name || user?.email }}</strong>,
        но у вас ещё нет роли на этом сайте. Обратитесь к администратору,
        чтобы получить доступ.
      </div>
    </div>
    <button class="access-notice__logout" type="button" @click="logout">
      Выйти
    </button>
  </div>
</template>

<script setup lang="ts">
const { user, logout } = useAuth()
</script>

<style scoped>
.access-notice { display: flex; align-items: flex-start; gap: 12px; padding: 14px 16px; background: rgba(234, 179, 8, .1); border: 1px solid rgba(234, 179, 8, .4); border-radius: 12px; font-family: system-ui, -apple-system, sans-serif; }
.access-notice__icon { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; background: #eab308; color: #09090b; border-radius: 50%; font-weight: 700; font-size: 14px; flex-shrink: 0; }
.access-notice__body { flex: 1; min-width: 0; }
.access-notice__title { font-size: 14px; font-weight: 600; color: #eab308; margin-bottom: 4px; }
.access-notice__text { font-size: 13px; color: #a1a1aa; line-height: 1.5; }
.access-notice__text strong { color: #fafafa; }
.access-notice__logout { flex-shrink: 0; padding: 6px 12px; background: transparent; border: 1px solid #27272a; border-radius: 6px; color: #a1a1aa; font-size: 12px; font-weight: 500; cursor: pointer; transition: color .15s, border-color .15s; }
.access-notice__logout:hover { color: #ef4444; border-color: #ef4444; }
</style>`

// ─── pages/no-access.vue ───────────────────────────────────────
const NO_ACCESS_VUE = `<template>
  <div class="no-access">
    <div class="no-access__card">
      <div class="no-access__icon">🔒</div>
      <h1 class="no-access__title">Доступ не выдан</h1>
      <p class="no-access__text">
        Вы успешно вошли как <strong>{{ user?.name || user?.email }}</strong>,
        но у вас пока нет роли на этом сайте.
      </p>
      <p class="no-access__hint">
        Попросите администратора выдать вам роль (USER, MANAGER или ADMIN)
        и нажмите «Обновить».
      </p>
      <div class="no-access__actions">
        <button class="no-access__btn no-access__btn--primary" type="button" @click="refresh">
          Обновить
        </button>
        <button class="no-access__btn no-access__btn--ghost" type="button" @click="logout">
          Выйти
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { user, fetchUser, logout } = useAuth()

async function refresh() {
  await fetchUser()
  if ((user.value?.roles?.length ?? 0) > 0) {
    await navigateTo('/')
  }
}
</script>

<style scoped>
.no-access { display: flex; align-items: center; justify-content: center; min-height: 70vh; padding: 32px 16px; font-family: system-ui, -apple-system, sans-serif; }
.no-access__card { width: 100%; max-width: 460px; padding: 32px; text-align: center; background: #141417; border: 1px solid #27272a; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,.5); }
.no-access__icon { font-size: 48px; line-height: 1; margin-bottom: 16px; }
.no-access__title { font-size: 22px; font-weight: 600; color: #fafafa; margin: 0 0 12px; }
.no-access__text { font-size: 14px; color: #a1a1aa; line-height: 1.5; margin: 0 0 8px; }
.no-access__text strong { color: #fafafa; }
.no-access__hint { font-size: 13px; color: #71717a; line-height: 1.5; margin: 0 0 24px; }
.no-access__actions { display: flex; justify-content: center; gap: 8px; }
.no-access__btn { padding: 10px 20px; border-radius: 8px; font-size: 13px; font-weight: 500; cursor: pointer; border: 1px solid transparent; transition: background .15s, color .15s, border-color .15s; }
.no-access__btn--primary { background: #00dc82; color: #09090b; }
.no-access__btn--primary:hover { background: #00b36b; }
.no-access__btn--ghost { background: transparent; color: #a1a1aa; border-color: #27272a; }
.no-access__btn--ghost:hover { color: #ef4444; border-color: #ef4444; }
</style>`

// ─── README.md ─────────────────────────────────────────────────
const README_MD = [
  '# OIDC-клиент для Nuxt',
  '',
  'Готовый набор файлов для подключения нового Nuxt-проекта к единому',
  'auth-серверу (MGD Auth). В комплекте — composable `useAuth`, серверные',
  'эндпоинты, middleware, плашка пользователя, баннер «нет доступа» и',
  'страница `/no-access`.',
  '',
  '## ⚡ Быстрая установка',
  '',
  '```bash',
  'curl -fsSL http://localhost:3000/api/downloads/install.mjs -o install.mjs && node install.mjs',
  '```',
  '',
  'Скрипт создаст все файлы и дополнит `.env`.',
  '',
  'После установки:',
  '',
  '1. Откройте `.env` и впишите реальные `NUXT_OIDC_CLIENT_ID` и `NUXT_OIDC_CLIENT_SECRET`.',
  '2. `npm install jose`',
  '3. Убедитесь, что `nuxt.config.ts` содержит `runtimeConfig` (см. ниже).',
  '4. `npm run dev`.',
  '',
  '## 📁 Файлы',
  '',
  '| Путь | Назначение |',
  '|------|------------|',
  '| `composables/useAuth.ts` | `user`, `fetchUser`, `login`, `logout`, `hasRole`, `hasAnyRole`, `isLoggedInNoAccess` |',
  '| `server/utils/auth-cookies.ts` | Чтение/запись токенов в httpOnly-cookie |',
  '| `server/api/auth/login.get.ts` | Редирект на auth-сервер (PKCE + state + nonce) |',
  '| `server/api/auth/callback.get.ts` | Обмен code → tokens, валидация id_token по JWKS |',
  '| `server/api/auth/me.get.ts` | Текущий пользователь + авто-refresh |',
  '| `server/api/auth/logout.get.ts` | OIDC RP-Initiated Logout (чистит cookie + редиректит на end_session) |',
  '| `middleware/auth.ts` | Только для залогиненных |',
  '| `middleware/manager.ts` | MANAGER / ADMIN; без ролей → /no-access |',
  '| `middleware/guest.ts` | Только для неавторизованных (для /login) |',
  '| `components/AuthUserMenu.vue` | Плашка профиля в шапке |',
  '| `components/AuthAccessNotice.vue` | Баннер «нет роли на сайте» |',
  '| `pages/no-access.vue` | Страница «доступ не выдан» |',
  '',
  '## ⚙️ Runtime-конфиг',
  '',
  '```ts',
  '// nuxt.config.ts',
  'export default defineNuxtConfig({',
  '  runtimeConfig: {',
  '    oidcClientId: \'\',',
  '    oidcClientSecret: \'\',',
  '    public: {',
  '      authServerUrl: \'http://localhost:3000\',',
  '      siteUrl: \'http://localhost:3001\',',
  '    },',
  '  },',
  '})',
  '```',
  '',
  '```dotenv',
  'NUXT_PUBLIC_AUTH_SERVER_URL=http://localhost:3000',
  'NUXT_PUBLIC_SITE_URL=http://localhost:3001',
  'NUXT_OIDC_CLIENT_ID=site_xxxxxxxxxxxxxxxx',
  'NUXT_OIDC_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  '```',
  '',
  '## 🔑 Регистрация сайта',
  '',
  '1. `/admin/sites` → **Создать**.',
  '2. `redirect_uri` = `<ваш siteUrl>/api/auth/callback`.',
  '3. Скопируйте `clientId` и `clientSecret` (secret показывается один раз).',
  '',
  '## 🧩 Использование',
  '',
  '### `useAuth`',
  '',
  '```vue',
  '<script setup lang="ts">',
  'const { user, fetchUser, hasRole, hasAnyRole, isLoggedInNoAccess } = useAuth()',
  'await fetchUser()',
  '</script>',
  '```',
  '',
  '| Метод | Описание |',
  '|-------|----------|',
  '| `user` | Реактивный `SiteAuthUser | null` |',
  '| `fetchUser()` | Загрузить пользователя с `/api/auth/me` |',
  '| `login(returnTo?)` | Редирект на auth-сервер |',
  '| `logout()` | Полный OIDC-логаут (клиент + auth-сервер) |',
  '| `hasRole(role)` | Есть ли конкретная роль на этом сайте |',
  '| `hasAnyRole()` | Есть ли хоть какая-то роль на этом сайте |',
  '| `isLoggedInNoAccess` | Залогинен, но ролей нет → показать «обратитесь к админу» |',
  '',
  '### 🚪 Кнопка «Выйти» — полный OIDC-логаут',
  '',
  'Просто вызовите `logout()` из `useAuth`. Под капотом:',
  '',
  '1. Клиент делает `navigateTo(\'/api/auth/logout\', { external: true })`.',
  '2. Клиентский `/api/auth/logout` чистит httpOnly-cookie и делает',
  '   `sendRedirect` на `${AUTH_SERVER}/api/oidc/end_session?post_logout_redirect_uri=${SITE_URL}`.',
  '3. Auth-сервер сбрасывает SSO-сессию (единый вход) и редиректит',
  '   обратно на сайт — на главную.',
  '',
  'В компоненте `AuthUserMenu` это уже встроено. Если делаете свою кнопку:',
  '',
  '```vue',
  '<script setup lang="ts">',
  'const { logout } = useAuth()',
  '</script>',
  '<template>',
  '  <button @click="logout">Выйти</button>',
  '</template>',
  '```',
  '',
  'Один клик → разлогинены и на этом сайте, и на auth-сервере. Если',
  'пользователь зайдёт на другой сайт, где та же SSO-сессия была активна,',
  'она тоже станет недействительной — потребуется войти заново.',
  '',
  '### Плашка в шапке',
  '',
  '```vue',
  '<header>',
  '  <NuxtLink to="/">My Site</NuxtLink>',
  '  <AuthUserMenu />',
  '</header>',
  '```',
  '',
  '### «Залогинен, но без роли»',
  '',
  '**1. Целая страница** (используется автоматически через `middleware: manager`):',
  '',
  '`/no-access` — показывается автоматически, если у пользователя нет ни одной роли.',
  '',
  '**2. Баннер в контенте:**',
  '',
  '```vue',
  '<script setup lang="ts">',
  'const { isLoggedInNoAccess } = useAuth()',
  '</script>',
  '<template>',
  '  <AuthAccessNotice v-if="isLoggedInNoAccess" />',
  '  <section v-else>...основной контент...</section>',
  '</template>',
  '```',
  '',
  '### Защита страниц',
  '',
  '```ts',
  '// Только залогиненные',
  'definePageMeta({ middleware: \'auth\' })',
  '',
  '// MANAGER или ADMIN (без ролей → /no-access)',
  'definePageMeta({ middleware: \'manager\' })',
  '',
  '// Только НЕ залогиненные (форма входа)',
  'definePageMeta({ middleware: \'guest\' })',
  '```',
  '',
  '## 👥 Роли',
  '',
  '| Роль | Значение |',
  '|------|----------|',
  '| `USER` | Обычный пользователь |',
  '| `MANAGER` | Управляющий (доступ по `middleware: manager`) |',
  '| `ADMIN` | Администратор сайта |',
  '',
  'Пользователь может быть `USER` на одном сайте и `ADMIN` на другом.',
  '',
  '## 🔒 Безопасность',
  '',
  '- Токены в httpOnly-cookie — недоступны из JS.',
  '- PKCE (S256) + state + nonce — защита от CSRF/replay.',
  '- id_token валидируется по JWKS через `jose`.',
  '- Refresh-token ротируется при каждом обновлении.',
  '- При replay — auth-сервер отзывает все токены на этот сайт.',
  '',
  '## 🔗 OIDC-эндпоинты auth-сервера',
  '',
  '- authorize: `${AUTH_SERVER}/api/oidc/authorize`',
  '- token: `${AUTH_SERVER}/api/oidc/token`',
  '- jwks: `${AUTH_SERVER}/api/oidc/jwks.json`',
  '- userinfo: `${AUTH_SERVER}/api/oidc/userinfo`',
  '- end_session: `${AUTH_SERVER}/api/oidc/end_session`',
  '- discovery: `${AUTH_SERVER}/.well-known/openid-configuration`',
  '',
  '## 🐛 Troubleshooting',
  '',
  '| Симптом | Причина |',
  '|---------|---------|',
  '| `invalid_state` / `invalid_nonce` | Истёк cookie (10 мин). Повтори вход. |',
  '| `invalid_client` | Неверные `NUXT_OIDC_CLIENT_ID/SECRET`. |',
  '| Пустой `user` | `NUXT_PUBLIC_SITE_URL` ≠ `redirect_uri` в админке. |',
  '| `Refresh failed` | Refresh-token истёк (30 дн.) или отозван. |',
  '| После logout не возвращает на сайт | `post_logout_redirect_uri` не в `redirect_uris` ни одного активного сайта. |',
].join('\n')

// ─── Реестр ────────────────────────────────────────────────────
export const DOWNLOADS: Record<string, DownloadFile> = {
  'useAuth.ts': {
    title: 'composables/useAuth.ts',
    description: 'Composable: user, fetchUser, login, logout, hasRole, hasAnyRole, isLoggedInNoAccess',
    language: 'typescript',
    path: 'composables/useAuth.ts',
    content: USE_AUTH_TS,
  },
  'server-utils-auth-cookies.ts': {
    title: 'server/utils/auth-cookies.ts',
    description: 'Утилиты для cookie токенов',
    language: 'typescript',
    path: 'server/utils/auth-cookies.ts',
    content: AUTH_COOKIES_TS,
  },
  'server-api-auth-login.get.ts': {
    title: 'server/api/auth/login.get.ts',
    description: 'Инициация OIDC-входа (PKCE)',
    language: 'typescript',
    path: 'server/api/auth/login.get.ts',
    content: LOGIN_GET_TS,
  },
  'server-api-auth-callback.get.ts': {
    title: 'server/api/auth/callback.get.ts',
    description: 'Callback: обмен code → tokens, валидация id_token по JWKS',
    language: 'typescript',
    path: 'server/api/auth/callback.get.ts',
    content: CALLBACK_GET_TS,
  },
  'server-api-auth-me.get.ts': {
    title: 'server/api/auth/me.get.ts',
    description: 'Текущий пользователь + авто-refresh при истечении access-token',
    language: 'typescript',
    path: 'server/api/auth/me.get.ts',
    content: ME_GET_TS,
  },
  'server-api-auth-logout.get.ts': {
    title: 'server/api/auth/logout.get.ts',
    description: 'OIDC RP-Initiated Logout: чистит cookie и редиректит на end_session',
    language: 'typescript',
    path: 'server/api/auth/logout.get.ts',
    content: LOGOUT_GET_TS,
  },
  'middleware-auth.ts': {
    title: 'middleware/auth.ts',
    description: 'Только для залогиненных',
    language: 'typescript',
    path: 'middleware/auth.ts',
    content: MIDDLEWARE_AUTH_TS,
  },
  'middleware-manager.ts': {
    title: 'middleware/manager.ts',
    description: 'MANAGER / ADMIN; без роли → /no-access',
    language: 'typescript',
    path: 'middleware/manager.ts',
    content: MIDDLEWARE_MANAGER_TS,
  },
  'middleware-guest.ts': {
    title: 'middleware/guest.ts',
    description: 'Только неавторизованные (для /login)',
    language: 'typescript',
    path: 'middleware/guest.ts',
    content: MIDDLEWARE_GUEST_TS,
  },
  'AuthUserMenu.vue': {
    title: 'components/AuthUserMenu.vue',
    description: 'Плашка профиля в шапке (с кнопкой выхода, работающей через OIDC-логаут)',
    language: 'vue',
    path: 'components/AuthUserMenu.vue',
    content: AUTH_USER_MENU_VUE,
  },
  'AuthAccessNotice.vue': {
    title: 'components/AuthAccessNotice.vue',
    description: 'Баннер «залогинен, но роли нет»',
    language: 'vue',
    path: 'components/AuthAccessNotice.vue',
    content: AUTH_ACCESS_NOTICE_VUE,
  },
  'no-access.vue': {
    title: 'pages/no-access.vue',
    description: 'Страница «доступ не выдан — обратитесь к администрации»',
    language: 'vue',
    path: 'pages/no-access.vue',
    content: NO_ACCESS_VUE,
  },
  'README.md': {
    title: 'README.md',
    description: 'Инструкция по интеграции',
    language: 'markdown',
    path: 'README.md',
    content: README_MD,
  },
}

// ─── Генератор install.mjs ─────────────────────────────────────
export function buildInstallScript(serverUrl: string): string {
  const filesObj: Record<string, string> = {}
  for (const [, file] of Object.entries(DOWNLOADS)) {
    filesObj[file.path] = file.content
  }

  const filesJson = JSON.stringify(filesObj, null, 2)

  return `#!/usr/bin/env node
/**
 * MGD Auth — установка клиентских файлов
 * Запускать в корне Nuxt-проекта:  node install.mjs
 */
import { writeFileSync, mkdirSync, existsSync, readFileSync, appendFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const SERVER_URL = ${JSON.stringify(serverUrl)}

const FILES = ${filesJson}

let written = 0
for (const [relPath, content] of Object.entries(FILES)) {
  const fullPath = join(process.cwd(), relPath)
  mkdirSync(dirname(fullPath), { recursive: true })
  writeFileSync(fullPath, content, 'utf8')
  console.log('  ✓ ' + relPath)
  written++
}

const envPath = join(process.cwd(), '.env')
const marker = '# MGD Auth client config'
const envBlock = [
  marker,
  'NUXT_PUBLIC_AUTH_SERVER_URL=' + SERVER_URL,
  'NUXT_PUBLIC_SITE_URL=http://localhost:3001',
  'NUXT_OIDC_CLIENT_ID=site_xxxxxxxxxxxxxxxx',
  'NUXT_OIDC_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
].join('\\n')

if (existsSync(envPath)) {
  const existing = readFileSync(envPath, 'utf8')
  if (!existing.includes(marker)) {
    appendFileSync(envPath, '\\n' + envBlock + '\\n')
    console.log('  ✓ .env (дополнен)')
  } else {
    console.log('  · .env уже содержит настройки')
  }
} else {
  writeFileSync(envPath, envBlock + '\\n')
  console.log('  ✓ .env (создан)')
}

console.log('')
console.log('Готово! Файлов: ' + written)
console.log('Впишите реальные NUXT_OIDC_CLIENT_ID/SECRET из админ-панели в .env')
`
}