import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { LOCKS, withAdvisoryLock } from '../utils/lock'

export default defineNitroPlugin(async () => {
  try {
    // 1. Current signing key — под advisory lock
    await withAdvisoryLock(LOCKS.SIGNING_KEY, async (tx) => {
      const currentKey = await tx.signingKey.findFirst({
        where: { current: true, active: true },
      })
      if (!currentKey) {
        const { publicKey, privateKey } = generateKeyPairSync('rsa', {
          modulusLength: 2048,
          publicKeyEncoding: { type: 'spki', format: 'pem' },
          privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
        })
        const kid = randomBytes(8).toString('hex')
        await tx.signingKey.create({
          data: {
            kid,
            publicKey,
            privateKey,
            algorithm: 'RS256',
            active: true,
            current: true,
          },
        })
        console.log('[init] Сгенерирован current signing key:', kid)
      }
    })

    // 2. Первичный главный админ — под advisory lock
    await withAdvisoryLock(LOCKS.INIT_ADMIN, async (tx) => {
      const userCount = await tx.user.count()
      if (userCount === 0) {
        const email = process.env.INIT_ADMIN_EMAIL
        const password = process.env.INIT_ADMIN_PASSWORD
        if (email && password) {
          await tx.user.create({
            data: {
              email: email.toLowerCase(),
              name: process.env.INIT_ADMIN_NAME || 'Admin',
              passwordHash: await hashPassword(password),
              isMainAdmin: true,
              emailVerified: true,
              mustChangePassword: true,
            },
          })
          console.log('[init] Создан главный админ (требуется смена пароля):', email)
        } else {
          console.warn(
            '[init] Пользователей нет. Задайте INIT_ADMIN_EMAIL и INIT_ADMIN_PASSWORD.',
          )
        }
      }
    })
  } catch (err) {
    console.error('[init] Ошибка инициализации:', err)
    console.warn('[init] Приложение запущено, но может работать некорректно.')
  }
})