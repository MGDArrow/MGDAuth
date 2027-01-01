export default defineEventHandler(async (event) => {
  const name = getRouterParam(event, 'name')
  if (!name) throw createError({ statusCode: 404, message: 'File not found' })

  // ─── install.mjs — публичный (нужен для curl из терминала) ─
  if (name === 'install.mjs') {
    const config = useRuntimeConfig(event)
    const script = buildInstallScript(config.public.authServerUrl)
    setHeader(event, 'Content-Type', 'text/javascript; charset=utf-8')
    setHeader(event, 'Content-Disposition', 'attachment; filename="install.mjs"')
    return script
  }

  // ─── Остальные файлы — только главному админу (без MFA) ────
  await requireMainAdmin(event)

  if (!DOWNLOADS[name]) {
    throw createError({ statusCode: 404, message: 'File not found' })
  }

  const file = DOWNLOADS[name]
  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  setHeader(event, 'Content-Disposition', `attachment; filename="${name}"`)
  return file.content
})