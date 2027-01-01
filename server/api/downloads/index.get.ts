import { requireMainAdmin } from "~~/server/utils/admin"

export default defineEventHandler(async (event) => {
  // Разрешаем главному админу без MFA — /download нужен для bootstrap
  await requireMainAdmin(event)

  const files = Object.entries(DOWNLOADS).map(([name, info]) => ({
    name,
    title: info.title,
    description: info.description,
    language: info.language,
  }))

  return [
    {
      name: 'install.mjs',
      title: 'install.mjs — установка всего сразу',
      description: 'Скрипт для cmd/bash: разворачивает все файлы и дописывает .env',
      language: 'javascript',
    },
    ...files,
  ]
})