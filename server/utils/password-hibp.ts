import { createHash } from 'node:crypto'

/**
 * Проверка через HaveIBeenPwned k-anonymity API.
 * Пароль передаётся только как 5-символьный SHA-1 префикс — сам пароль
 * и даже полный хеш на сервер HIBP не уходят.
 *
 * Включается env-переменной: ENABLE_HIBP_CHECK=true
 * Fail-open: если API недоступен или таймаут — пропускаем.
 */
export async function isPasswordPwned(password: string): Promise<boolean> {
  if (process.env.ENABLE_HIBP_CHECK !== 'true') return false

  const hash = createHash('sha1').update(password).digest('hex').toUpperCase()
  const prefix = hash.slice(0, 5)
  const suffix = hash.slice(5)

  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return false
    const text = await res.text()
    for (const line of text.split('\n')) {
      const [s, count] = line.split(':')
      if (s === suffix && Number(count) > 0) return true
    }
  } catch (err) {
    console.error('[hibp] failed:', err)
  }
  return false
}

export async function assertPasswordPolicy(password: string): Promise<void> {
  const err = validatePassword(password)
  if (err) throw createError({ statusCode: 400, message: err })

  if (await isPasswordPwned(password)) {
    throw createError({
      statusCode: 400,
      message: 'Этот пароль был скомпрометирован в утечках. Выберите другой.',
    })
  }
}