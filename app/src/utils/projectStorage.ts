const DATABASE_NAME = 'stories-studio'
const DATABASE_VERSION = 1
const STORE_NAME = 'projects'
const CURRENT_PROJECT_KEY = 'current'
const PROJECT_PREFIX = 'project:'

type StoredProject<T> = {
  id: string
  name: string
  updatedAt: number
  data: T
}

export type ProjectSummary = {
  id: string
  name: string
  updatedAt: number
}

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
      transaction.objectStore(STORE_NAME).put(project, CURRENT_PROJECT_KEY)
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
      const request = transaction.objectStore(STORE_NAME).get(CURRENT_PROJECT_KEY)
      request.onsuccess = () => resolve((request.result as T | undefined) ?? null)
      request.onerror = () => reject(request.error ?? new Error('Не удалось загрузить проект.'))
    })
  } finally {
    database.close()
  }
}

export async function saveNamedProject<T>(id: string, name: string, data: T): Promise<void> {
  const database = await openDatabase()

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      const project: StoredProject<T> = { id, name, updatedAt: Date.now(), data }
      transaction.objectStore(STORE_NAME).put(project, `${PROJECT_PREFIX}${id}`)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Не удалось сохранить проект.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Сохранение проекта отменено.'))
    })
  } finally {
    database.close()
  }
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const database = await openDatabase()

  try {
    return await new Promise<ProjectSummary[]>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly')
      const request = transaction.objectStore(STORE_NAME).getAll()
      request.onsuccess = () => {
        const projects = (request.result as Array<StoredProject<unknown>>)
          .filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.updatedAt === 'number' && 'data' in item)
          .map(({ id, name, updatedAt }) => ({ id, name, updatedAt }))
          .sort((a, b) => b.updatedAt - a.updatedAt)
        resolve(projects)
      }
      request.onerror = () => reject(request.error ?? new Error('Не удалось получить список проектов.'))
    })
  } finally {
    database.close()
  }
}

export async function loadNamedProject<T>(id: string): Promise<T | null> {
  const database = await openDatabase()

  try {
    return await new Promise<T | null>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly')
      const request = transaction.objectStore(STORE_NAME).get(`${PROJECT_PREFIX}${id}`)
      request.onsuccess = () => resolve((request.result as StoredProject<T> | undefined)?.data ?? null)
      request.onerror = () => reject(request.error ?? new Error('Не удалось загрузить выбранный проект.'))
    })
  } finally {
    database.close()
  }
}

export async function renameNamedProject(id: string, name: string): Promise<void> {
  const database = await openDatabase()

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      const store = transaction.objectStore(STORE_NAME)
      const key = `${PROJECT_PREFIX}${id}`
      const request = store.get(key)

      request.onsuccess = () => {
        const project = request.result as StoredProject<unknown> | undefined
        if (!project) {
          transaction.abort()
          reject(new Error('Сохранённый проект не найден.'))
          return
        }
        store.put({ ...project, name, updatedAt: Date.now() }, key)
      }
      request.onerror = () => reject(request.error ?? new Error('Не удалось найти проект для переименования.'))
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Не удалось переименовать проект.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Переименование проекта отменено.'))
    })
  } finally {
    database.close()
  }
}

export async function deleteNamedProject(id: string): Promise<void> {
  const database = await openDatabase()

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).delete(`${PROJECT_PREFIX}${id}`)
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Не удалось удалить проект.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Удаление проекта отменено.'))
    })
  } finally {
    database.close()
  }
}
