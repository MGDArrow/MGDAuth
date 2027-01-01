export function getWebAuthnConfig() {
  return {
    rpName: process.env.WEBAUTHN_RP_NAME || 'MGD Auth',
    rpID: process.env.WEBAUTHN_RP_ID || 'localhost',
    origin: process.env.WEBAUTHN_ORIGIN || 'http://localhost:3000',
  }
}

export const CHALLENGE_COOKIE = 'webauthn_challenge'
const CHALLENGE_TTL = 300 // 5 минут

export function setChallengeCookie(event: any, challenge: string, prefix = '') {
  setCookie(event, prefix + CHALLENGE_COOKIE, challenge, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: CHALLENGE_TTL,
  })
}

export function getChallengeCookie(event: any, prefix = ''): string | null {
  return getCookie(event, prefix + CHALLENGE_COOKIE) || null
}

export function clearChallengeCookie(event: any, prefix = '') {
  deleteCookie(event, prefix + CHALLENGE_COOKIE, { path: '/' })
}