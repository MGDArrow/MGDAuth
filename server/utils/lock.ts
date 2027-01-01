import type { Prisma } from '@prisma/client'

/**
 * Postgres advisory lock IDs. Каждое значение — уникальный «ключ»,
 * который гарантирует, что только одна транзакция одновременно
 * выполняет критическую секцию (например, создание signing key).
 */
export const LOCKS = {
  SIGNING_KEY: 1001,
  INIT_ADMIN: 1002,
} as const

/**
 * Выполняет fn внутри транзакции, удерживая pg_advisory_xact_lock.
 * Лок автоматически освобождается при завершении транзакции (commit/rollback),
 * поэтому безопасен даже при падении.
 */
export async function withAdvisoryLock<T>(
  lockId: number,
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockId})`
    return fn(tx)
  })
}