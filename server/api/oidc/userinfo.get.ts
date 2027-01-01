export default defineEventHandler(async (event) => {
  const auth = getHeader(event, 'authorization') || ''
  if (!auth.startsWith('Bearer ')) {
    throw createError({ statusCode: 401, message: 'Missing access token' })
  }

  const token = auth.slice(7)
  const payload = await verifyJwt(token)

  const user = await prisma.user.findUnique({ where: { id: payload.sub as string } })
  if (!user || !user.isActive) throw createError({ statusCode: 401, message: 'invalid_token' })

  const scopes = String(payload.scope || '').split(' ').filter(Boolean)
  const result: Record<string, any> = { sub: user.id }

  if (scopes.includes('email')) {
    result.email = user.email
    result.email_verified = user.emailVerified
  }
  if (scopes.includes('profile')) {
    result.name = user.name
  }
  if (scopes.includes('roles')) {
    result.roles = payload.roles || []
  }

  return result
})