export default defineEventHandler(async (event) => {
  await requireAdmin(event)

  const body = await readBody(event)
  const { email, name, password, isMainAdmin } = body || {}

  if (!email || !password) {
    throw createError({ statusCode: 400, message: 'Email и пароль обязательны' })
  }
  await assertPasswordPolicy(String(password))

  const normalizedEmail = String(email).toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
  if (existing) {
    throw createError({ statusCode: 400, message: 'Email уже используется' })
  }

  const user = await prisma.user.create({
    data: {
      email: normalizedEmail,
      name: name || null,
      passwordHash: await hashPassword(String(password)),
      isMainAdmin: !!isMainAdmin,
      emailVerified: true,
    },
    select: {
      id: true,
      email: true,
      name: true,
      isMainAdmin: true,
      isActive: true,
      createdAt: true,
    },
  })

  await auditLog(event, 'admin.user.created', user.id, {
    email: normalizedEmail,
    isMainAdmin: !!isMainAdmin,
  })

  return user
})