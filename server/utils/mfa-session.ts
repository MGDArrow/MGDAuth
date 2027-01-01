import type { H3Event } from 'h3'

export const MFA_COOKIE_NAME = 'mfa_pending'
const MFA_TTL_MS = 10 * 60 * 1000

export async function createMfaPendingSession(event: H3Event, userId: string) {
  const token = randomToken(32)
  const tokenHash = hashToken(token)

  await prisma.mfaPendingSession.create({
    data: {
      tokenHash,
      userId,
      expiresAt: new Date(Date.now() + MFA_TTL_MS),
    },
  })

  setCookie(event, MFA_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 600,
  })

  return token
}

export async function getMfaPendingSession(event: H3Event) {
  const token = getCookie(event, MFA_COOKIE_NAME)
  if (!token) return null

  const tokenHash = hashToken(token)
  const session = await prisma.mfaPendingSession.findUnique({
    where: { tokenHash },
    include: { user: true },
  })

  if (!session) return null
  if (session.expiresAt < new Date()) {
    await prisma.mfaPendingSession.delete({ where: { id: session.id } }).catch(() => {})
    deleteCookie(event, MFA_COOKIE_NAME, { path: '/' })
    return null
  }

  return session
}

export async function destroyMfaPendingSession(event: H3Event) {
  const token = getCookie(event, MFA_COOKIE_NAME)
  if (token) {
    const tokenHash = hashToken(token)
    await prisma.mfaPendingSession.deleteMany({ where: { tokenHash } })
  }
  deleteCookie(event, MFA_COOKIE_NAME, { path: '/' })
}