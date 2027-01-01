export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const id = String(body?.id || '')

  if (!id) throw createError({ statusCode: 400, message: 'Missing id' })

  const session = await getSession(event)
  if (!session) throw createError({ statusCode: 401, message: 'Unauthorized' })

  const pending = await prisma.pendingAuthorization.findUnique({ where: { id } })
  if (!pending) throw createError({ statusCode: 404, message: 'Not found' })
  if (pending.userId !== session.user.id) throw createError({ statusCode: 403, message: 'Forbidden' })

  await prisma.pendingAuthorization.delete({ where: { id } }).catch(() => {})

  const url = new URL(pending.redirectUri)
  url.searchParams.set('error', 'access_denied')
  if (pending.state) url.searchParams.set('state', pending.state)

  return { ok: true, redirectTo: url.toString() }
})