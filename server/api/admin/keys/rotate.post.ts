export default defineEventHandler(async (event) => {
  const session = await requireAdmin(event)

  const newKey = await rotateSigningKey()

  await auditLog(event, 'admin.key.rotated', session.user.id, { kid: newKey.kid })

  return {
    id: newKey.id,
    kid: newKey.kid,
    createdAt: newKey.createdAt,
  }
})