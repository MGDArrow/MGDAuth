import { SignJWT, jwtVerify, importPKCS8, importSPKI, exportJWK } from 'jose'
import { withAdvisoryLock, LOCKS } from './lock'

/**
 * Окно, в течение которого старый signing key остаётся active после ротации.
 * Должно быть ≥ TTL access-токена (1 час), иначе клиенты с закэшированным
 * JWKS не смогут верифицировать уже выданные токены.
 */
export const SIGNING_KEY_GRACE_MS = 60 * 60 * 1000 // 1 час

function getIssuer(): string {
  const config = useRuntimeConfig()
  return config.public.authServerUrl || 'http://localhost:3000'
}

export async function getCurrentSigningKey() {
  const key = await prisma.signingKey.findFirst({ where: { current: true, active: true } })
  if (key) return key

  const fallback = await prisma.signingKey.findFirst({
    where: { active: true },
    orderBy: { createdAt: 'desc' },
  })
  if (fallback) return fallback

  const { generateKeyPairSync, randomBytes } = await import('node:crypto')
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  })
  const kid = randomBytes(8).toString('hex')

  return prisma.signingKey.create({
    data: { kid, publicKey, privateKey, algorithm: 'RS256', active: true, current: true },
  })
}

export async function getActiveSigningKeys() {
  return prisma.signingKey.findMany({
    where: { active: true },
    orderBy: { createdAt: 'desc' },
  })
}

export async function signJwt(
  payload: Record<string, any>,
  options: { expiresIn: string; audience: string; subject?: string },
) {
  const key = await getCurrentSigningKey()
  const privateKey = await importPKCS8(key.privateKey, 'RS256')

  const jwt = new SignJWT(payload)
    .setProtectedHeader({ alg: 'RS256', kid: key.kid })
    .setIssuer(getIssuer())
    .setIssuedAt()
    .setExpirationTime(options.expiresIn)
    .setAudience(options.audience)

  if (options.subject) jwt.setSubject(options.subject)

  return jwt.sign(privateKey)
}

export async function verifyJwt(token: string, options?: { audience?: string }) {
  const keys = await getActiveSigningKeys()
  if (!keys.length) throw new Error('No active signing keys')

  let lastError: any
  for (const key of keys) {
    try {
      const publicKey = await importSPKI(key.publicKey, 'RS256')
      const { payload } = await jwtVerify(token, publicKey, {
        issuer: getIssuer(),
        ...(options?.audience ? { audience: options.audience } : {}),
      })
      return payload
    } catch (e) {
      lastError = e
    }
  }
  throw lastError
}

export async function getJwks() {
  const keys = await getActiveSigningKeys()

  const jwks = await Promise.all(
    keys.map(async (key) => {
      const publicKey = await importSPKI(key.publicKey, 'RS256')
      const jwk = await exportJWK(publicKey)
      return { ...jwk, kid: key.kid, use: 'sig', alg: key.algorithm }
    }),
  )

  return { keys: jwks }
}

/**
 * Ротация signing key с grace-периодом:
 *   - старый current → current: false, active остаётся true;
 *   - deactivatedAt = начало grace-периода (по нему потом чистит cleanup);
 *   - новый ключ → current: true, active: true.
 *
 * Выполняется под pg_advisory_xact_lock, чтобы параллельные вызовы
 * (два админа нажали «ротировать», multi-instance init) не создали
 * два «current»-ключа одновременно.
 */
export async function rotateSigningKey() {
  return withAdvisoryLock(LOCKS.SIGNING_KEY, async (tx) => {
    await tx.signingKey.updateMany({
      where: { current: true },
      data: {
        current: false,
        deactivatedAt: new Date(),
      },
    })

    const { generateKeyPairSync, randomBytes } = await import('node:crypto')
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    })
    const kid = randomBytes(8).toString('hex')

    return tx.signingKey.create({
      data: { kid, publicKey, privateKey, algorithm: 'RS256', active: true, current: true },
    })
  })
}

/**
 * Деактивирует signing keys, у которых grace-период истёк.
 * Вызывается из cleanup-плагина (или вручную / из cron).
 */
export async function deactivateExpiredSigningKeys(graceMs = SIGNING_KEY_GRACE_MS) {
  return prisma.signingKey.updateMany({
    where: {
      active: true,
      current: false,
      deactivatedAt: { lt: new Date(Date.now() - graceMs) },
    },
    data: { active: false },
  })
}