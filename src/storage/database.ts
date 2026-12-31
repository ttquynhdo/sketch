import { createStore, type UseStore } from 'idb-keyval'

/** How long one attempt may take before it counts as failed. */
export const TIMEOUT_MS = 4000

/**
 * A read or a write. It may be run a second time, so it must give the same result if the first try
 * was in fact stored.
 */
type Operation<T> = (store: UseStore, retrying: boolean) => Promise<T>

/** Settles as `promise` does, or rejects when it has not settled in time. */
async function within<T>(promise: Promise<T>, onTimeout?: () => void): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      onTimeout?.()
      reject(new Error('Storage timed out'))
    }, TIMEOUT_MS)
  })
  try {
    return await Promise.race([promise, deadline])
  } finally {
    clearTimeout(timer)
  }
}

/** One cached connection: idb-keyval keeps it for good, even after it has stopped working. */
function connect(dbName: string, storeName: string) {
  return {
    store: createStore(dbName, storeName),
    connection: undefined as IDBDatabase | undefined,
  }
}

/**
 * One try. Once given up on, it can no longer write over anything newer: a transaction it has
 * not started yet (a slow open) is never used, and one under way is aborted. One that can no
 * longer be aborted is already committing, and IndexedDB runs it before any made after it.
 */
async function attempt<T>(
  handle: ReturnType<typeof connect>,
  operation: Operation<T>,
  retrying: boolean,
): Promise<T> {
  let abandoned = false
  let transaction: IDBTransaction | undefined
  const abort = () => {
    try {
      transaction?.abort()
    } catch {
      // Already finished or committing.
    }
  }
  const use: UseStore = (mode, callback) =>
    handle.store(mode, (objectStore) => {
      transaction = objectStore.transaction
      handle.connection = transaction.db
      if (abandoned) {
        abort()
        transaction.db.close()
        throw new Error('Storage timed out')
      }
      return callback(objectStore)
    })

  return within(operation(use, retrying), () => {
    abandoned = true
    abort()
  })
}

/**
 * A database with one store. An operation that fails or hangs is run once more on a new
 * connection: iPad Safari drops connections while the app is in the background. Each database has
 * its own line of writes, so that one that is stuck does not hold up the others.
 */
export function database(dbName: string, storeName: string) {
  let current = connect(dbName, storeName)
  // The last write asked for. Writes run one at a time, so that a retried one cannot land after
  // one made later.
  let writes: Promise<unknown> = Promise.resolve()

  async function run<T>(operation: Operation<T>, retrying = false): Promise<T> {
    const used = current
    try {
      return await attempt(used, operation, retrying)
    } catch (error) {
      // Another operation may have reconnected already.
      if (used === current) {
        used.connection?.close()
        current = connect(dbName, storeName)
      }
      if (retrying) throw error
      return run(operation, true)
    }
  }

  return {
    /** Waits for the writes asked for before it, though not for ever. Never rejects. */
    async read<T>(operation: Operation<T>, fallback: T): Promise<T> {
      await within(writes).catch(() => {})
      try {
        return await run(operation)
      } catch {
        return fallback
      }
    },

    /** Whether it was stored. Never rejects. */
    write(operation: Operation<void>): Promise<boolean> {
      const result = writes
        .then(() => run(operation))
        .then(
          () => true,
          () => false,
        )
      writes = result
      return result
    },
  }
}
