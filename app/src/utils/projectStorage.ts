const DATABASE_NAME = 'stories-studio'
const DATABASE_VERSION = 1
const STORE_NAME = 'projects'
const PROJECT_KEY = 'current'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)

    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME)
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Не удалось открыть хранилище проекта.'))
  })
}

export async function saveProject<T>(project: T): Promise<void> {
  const database = await openDatabase()

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).put(project, PROJECT_KEY)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Не удалось сохранить проект.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Сохранение проекта отменено.'))
    })
  } finally {
    database.close()
  }
}

export async function loadProject<T>(): Promise<T | null> {
  const database = await openDatabase()

  try {
    return await new Promise<T | null>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly')
      const request = transaction.objectStore(STORE_NAME).get(PROJECT_KEY)
      request.onsuccess = () => resolve((request.result as T | undefined) ?? null)
      request.onerror = () => reject(request.error ?? new Error('Не удалось загрузить проект.'))
    })
  } finally {
    database.close()
  }
}
