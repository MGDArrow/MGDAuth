import type { H3Event } from 'h3'
import { getRequestIP } from 'h3'

export const SESSION_COOKIE_NAME = 'auth_session'
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000 // 30 дней

export async function createSession(event: H3Event, userId: string) {
  const token = randomToken(32)
  const tokenHash = hashToken(token)
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      userAgent: getHeader(event, 'user-agent') || null,
      ip: getRequestIP(event) || null,
    },
  })

  setCookie(event, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })

  return token
}

export async function getSession(event: H3Event) {
  const token = getCookie(event, SESSION_COOKIE_NAME)
  if (!token) return null

  const tokenHash = hashToken(token)
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  })

  if (!session) return null

  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {})
    return null
  }

  if (!session.user.isActive) return null

  return session
}

export async function destroySession(event: H3Event) {
  const token = getCookie(event, SESSION_COOKIE_NAME)
  if (token) {
    const tokenHash = hashToken(token)
    await prisma.session.deleteMany({ where: { tokenHash } })
  }
  deleteCookie(event, SESSION_COOKIE_NAME, { path: '/' })
}