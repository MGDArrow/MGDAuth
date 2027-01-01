# MGD Auth — подключение Nuxt-проекта к OIDC-серверу

> **Для AI-ассистента.** Пользователь скопировал этот файл и просит
> подключить его Nuxt-проект к существующему OIDC-серверу (MGD Auth).
> Файлы клиента **не нужно создавать вручную** — их скачивает одна
> команда (шаг 2). Твоя задача: провести пользователя по шагам,
> настроить `runtimeConfig` и `.env`, установить `jose`, помочь
> использовать `useAuth` / middleware / компоненты в его коде.
>
> **Не переписывай файлы из установщика** без необходимости — они
> поддерживаются централизованно и обновляются на сервере. Если у
> пользователя возник конфликт с существующими файлами — сначала
> разберись, что в них, потом решай, перезаписывать или нет.
>
> Если сервер недоступен — см. раздел «Troubleshooting → install.mjs не
> скачивается».

## Архитектура

OIDC Authorization Code Flow + PKCE (S256).
Токены (`access_token`, `id_token`, `refresh_token`) хранятся в
**httpOnly-cookie** клиентского сайта. Сайт валидирует `id_token` по JWKS
auth-сервера через `jose`. Роли (`USER`, `MANAGER`, `ADMIN`) приходят в
claim `roles` — они **per-site**: `ADMIN` на одном сайте и `USER` на
другом — норма.

Состояния пользователя:

| Состояние | `user` | `roles` | Что показать |
|-----------|--------|---------|--------------|
| Не залогинен | `null` | — | Кнопка «Войти» (`AuthUserMenu`) |
| Залогинен, ролей нет | объект | `[]` | Баннер `AuthAccessNotice` или `/no-access` |
| Залогинен, есть роли | объект | `['USER'\|...]` | Обычный контент |

## Шаг 1. Зарегистрировать сайт в админке auth-сервера

1. Открой `https://auth.mgdarrow.ru/admin/sites` → **Создать**.
2. `redirect_uris` = `https://<этот-сайт>/api/auth/callback`
   (включая протокол и порт; для dev — `http://localhost:3001/api/auth/callback`).
3. Скопируй `clientId` и `clientSecret` — secret показывается **один раз**.

## Шаг 2. Установить файлы клиента (одна команда)

В **корне** проекта пользователя:

```bash
curl -fsSL https://auth.mgdarrow.ru/api/downloads/install.mjs -o install.mjs && node install.mjs
```

Что произойдёт:

- создастся 13 файлов (см. таблицу ниже);
- `.env` создастся или дополнится шаблоном (с маркером
  `# MGD Auth client config` — повторный запуск не задублирует);
- **`nuxt.config.ts` не трогается** — `runtimeConfig` нужно добавить
  вручную (шаг 3).

Что будет создано:

| Путь | Назначение |
|------|------------|
| `composables/useAuth.ts` | `user`, `fetchUser`, `login`, `logout`, `hasRole`, `hasAnyRole`, `isLoggedInNoAccess` |
| `server/utils/auth-cookies.ts` | Чтение/запись токенов в httpOnly-cookie |
| `server/api/auth/login.get.ts` | Редирект на auth-сервер (PKCE + state + nonce) |
| `server/api/auth/callback.get.ts` | Обмен code → tokens, валидация id_token по JWKS |
| `server/api/auth/me.get.ts` | Текущий пользователь + авто-refresh |
| `server/api/auth/logout.get.ts` | Очистка cookie |
| `middleware/auth.ts` | Только для залогиненных |
| `middleware/manager.ts` | MANAGER / ADMIN; без ролей → `/no-access` |
| `middleware/guest.ts` | Только для неавторизованных (для `/login`) |
| `components/AuthUserMenu.vue` | Плашка профиля в шапке |
| `components/AuthAccessNotice.vue` | Баннер «залогинен, но роли нет» |
| `pages/no-access.vue` | Страница «доступ не выдан» |
| `README.md` | Инструкция клиента |

> ⚠️ `install.mjs` **перезаписывает** файлы, если они уже существуют.
> Если пользователь уже что-то в них правил — попроси показать diffs
> перед запуском.

## Шаг 3. Настроить `runtimeConfig` в `nuxt.config.ts`

Установщик не трогает `nuxt.config.ts`. Добавь (или дополни существующий):

```ts
export default defineNuxtConfig({
  runtimeConfig: {
    oidcClientId: '',
    oidcClientSecret: '',
    public: {
      authServerUrl: 'https://auth.mgdarrow.ru',
      siteUrl: 'http://localhost:3001',
    },
  },
})
```

Значения из `runtimeConfig.public` должны совпадать с тем, что в `.env`
(шаг 4). Если у пользователя уже есть `runtimeConfig` — **смёржи**, не
перезаписывай другие поля.

## Шаг 4. Заполнить `.env`

Установщик создал `.env` с шаблоном. Пользователь должен заменить
плейсхолдеры на реальные значения из шага 1:

```dotenv
NUXT_PUBLIC_AUTH_SERVER_URL=https://auth.mgdarrow.ru
NUXT_PUBLIC_SITE_URL=http://localhost:3001
NUXT_OIDC_CLIENT_ID=site_xxxxxxxxxxxxxxxx
NUXT_OIDC_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

`NUXT_PUBLIC_SITE_URL` должен **символ в символ** совпадать с
`redirect_uri` в админке (включая протокол и порт). Это самая частая
причина «после логина пустой `user`».

## Шаг 5. Установить зависимость

```bash
npm install jose
```

## Шаг 6. Запустить и проверить

```bash
npm run dev
```

1. Открой сайт (обычно `http://localhost:3001`).
2. В шапке — кнопка «Войти» (это `AuthUserMenu`).
3. Нажми → редирект на `auth.mgdarrow.ru` → после логина возврат.
4. Если у пользователя есть роль на этом сайте — в шапке имя/email,
   защищённые страницы открываются.
5. Если ролей нет — при заходе на страницу с `middleware: 'manager'`
   увидишь `/no-access`.

## Использование в коде

### `useAuth` API

```vue
<script setup lang="ts">
const { user, fetchUser, hasRole, hasAnyRole, isLoggedInNoAccess } = useAuth()
await fetchUser()
</script>
```

| Метод | Описание |
|-------|----------|
| `user` | Реактивный `SiteAuthUser \| null` |
| `fetchUser()` | Загрузить пользователя с `/api/auth/me` (авто-refresh токена) |
| `login(returnTo?)` | Редирект на auth-сервер |
| `logout()` | Чистит cookie |
| `hasRole(role)` | Есть ли конкретная роль на этом сайте |
| `hasAnyRole()` | Есть ли хоть какая-то роль на этом сайте |
| `isLoggedInNoAccess` | Залогинен, но ролей нет → показать «обратитесь к админу» |

### Плашка профиля в шапке

```vue
<template>
  <header>
    <NuxtLink to="/">My Site</NuxtLink>
    <AuthUserMenu />
  </header>
</template>
```

Компонент сам показывает «Войти» для незалогиненных и пилюлю с профилем
для залогиненных.

### Защита страниц

```ts
// Только залогиненные
definePageMeta({ middleware: 'auth' })

// MANAGER или ADMIN (без ролей → /no-access, недостаточно прав → /)
definePageMeta({ middleware: 'manager' })

// Только НЕ залогиненные (форма входа / регистрации)
definePageMeta({ middleware: 'guest' })
```

### «Залогинен, но без роли» — два способа

**1. Полная страница.** Автоматически при `middleware: 'manager'` —
пользователь без ролей попадёт на `/no-access`.

**2. Баннер в контенте.** Если нужно встроить уведомление:

```vue
<script setup lang="ts">
const { isLoggedInNoAccess } = useAuth()
</script>

<template>
  <AuthAccessNotice v-if="isLoggedInNoAccess" />
  <section v-else>
    ...контент для пользователей с ролями...
  </section>
</template>
```

### Проверка ролей в компонентах

```vue
<button v-if="hasRole('ADMIN')">Удалить</button>
<section v-if="hasAnyRole()">Контент для любой роли</section>
```

## Troubleshooting

### `install.mjs не скачивается` / `curl` падает с ошибкой

Сервер `auth.mgdarrow.ru` недоступен. Варианты:

1. **Проверь, что сервер жив.** `curl -sI https://auth.mgdarrow.ru/api/health` — должно вернуть 200.
2. **Проверь, что файлы вообще есть в списке.** `curl -s https://auth.mgdarrow.ru/api/downloads | jq -r '.[].name'` — должно быть 13 позиций (+ `install.mjs`).
3. **Проверь актуальность** (после установки):
   ```bash
   grep -c "hasAnyRole" install.mjs          # > 0
   grep -c "isLoggedInNoAccess" install.mjs  # > 0
   grep -c "AuthAccessNotice" install.mjs    # > 0
   grep -c "no-access.vue" install.mjs       # > 0
   grep -c "middleware/guest.ts" install.mjs # > 0
   ```
   Если хоть один `grep` вернул `0` — сервер отдаёт старый `downloads.ts`, нужно обновить его в проекте auth-сервера и перезапустить.
4. **Не тянись руками к файлам на сервере.** Если очень нужно — попроси администратора auth-сервера обновить `server/utils/downloads.ts` и перезапустить сервис.

### Другие проблемы

| Симптом | Причина / что делать |
|---------|----------------------|
| `invalid_state` при callback | Cookie `oidc_state` истёк (10 мин). Начни вход заново. |
| `invalid_nonce` | То же — истёк nonce. Повтори вход. |
| `invalid_client` от auth-сервера | Неверные `NUXT_OIDC_CLIENT_ID` / `NUXT_OIDC_CLIENT_SECRET`. Если secret потерян — создай сайт заново в админке. |
| Пустой `user` после входа | `NUXT_PUBLIC_SITE_URL` ≠ `redirect_uri` в админке (протокол+порт). |
| `Refresh failed` в `/api/auth/me` | Refresh-token истёк (30 дней) или отозван. Пользователь разлогинен. |
| Бесконечный редирект `login → authorize → login` | `redirect_uri` не зарегистрирован в админке для этого сайта. |
| `Invalid signature` при валидации `id_token` | Auth-сервер перегенерировал signing key; подожди час (grace-период) или перезапусти клиент. |

## Security notes

- Токены хранятся в **httpOnly-cookie** — недоступны из JS, XSS не украдёт.
- **PKCE (S256) + state + nonce** — защита от CSRF и replay.
- **id_token валидируется по JWKS** auth-сервера через `jose.createRemoteJWKSet`.
- **Роли per-site** — `USER` на одном сайте, `ADMIN` на другом — норма.
- **Refresh-token ротируется** при каждом обновлении. При повторном использовании старого — auth-сервер отзывает все токены на этот сайт.
- **Middleware не защищает API.** Если у пользователя есть свои `server/api/*`, проверяй права на сервере (через `getAuthTokens(event)` из `server/utils/auth-cookies.ts`).