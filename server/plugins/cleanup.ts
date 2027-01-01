import { runCleanup } from "../utils/cleanup"

export default defineNitroPlugin(() => {
  const run = async () => {
    try {
      const stats = await runCleanup()
      const total = Object.values(stats).reduce((a, b) => a + b, 0)
      if (total > 0) console.log('[cleanup] removed/updated:', stats)
    } catch (err) {
      console.error('[cleanup] failed:', err)
    }
  }

  // Первый запуск через минуту после старта (дать приложению подняться)
  const initial = setTimeout(run, 60_000)
  initial.unref?.()

  // Далее — каждый час
  const timer = setInterval(run, 60 * 60 * 1000)
  timer.unref?.()
})