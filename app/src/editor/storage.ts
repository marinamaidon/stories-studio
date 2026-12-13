import type { StoryDocument } from './model'

const DATABASE_NAME = 'stories-studio'
const DATABASE_VERSION = 1
const PROJECTS_STORE = 'projects'
const ASSETS_STORE = 'assets'

interface PhotoAssetRecord {
  id: string
  blob: Blob
  name: string
  type: string
  createdAt: string
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Локальное хранилище недоступно в этом браузере.'))
      return
    }

    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)

    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains(PROJECTS_STORE)) {
        database.createObjectStore(PROJECTS_STORE, { keyPath: 'id' })
      }
      if (!database.objectStoreNames.contains(ASSETS_STORE)) {
        database.createObjectStore(ASSETS_STORE, { keyPath: 'id' })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Не удалось открыть хранилище.'))
    request.onblocked = () => reject(new Error('Хранилище занято другой вкладкой. Закрой другие вкладки Stories Studio и повтори попытку.'))
  })
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Операция с хранилищем не выполнена.'))
  })
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase()
  try {
    const transaction = database.transaction(storeName, mode)
    const result = await requestResult(action(transaction.objectStore(storeName)))
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error ?? new Error('Не удалось завершить операцию.'))
      transaction.onabort = () => reject(transaction.error ?? new Error('Операция отменена.'))
    })
    return result
  } finally {
    database.close()
  }
}

export function saveProject(project: StoryDocument): Promise<IDBValidKey> {
  return withStore(PROJECTS_STORE, 'readwrite', (store) => store.put(project))
}

export function getProject(id: string): Promise<StoryDocument | undefined> {
  return withStore(PROJECTS_STORE, 'readonly', (store) => store.get(id))
}

export function listProjects(): Promise<StoryDocument[]> {
  return withStore(PROJECTS_STORE, 'readonly', (store) => store.getAll())
}

export function deleteProject(id: string): Promise<undefined> {
  return withStore(PROJECTS_STORE, 'readwrite', (store) => store.delete(id))
}

export function savePhotoAsset(id: string, file: Blob, name = 'photo'): Promise<IDBValidKey> {
  const record: PhotoAssetRecord = {
    id,
    blob: file,
    name,
    type: file.type,
    createdAt: new Date().toISOString(),
  }
  return withStore(ASSETS_STORE, 'readwrite', (store) => store.put(record))
}

export async function getPhotoAsset(id: string): Promise<PhotoAssetRecord | undefined> {
  return withStore(ASSETS_STORE, 'readonly', (store) => store.get(id))
}

export function deletePhotoAsset(id: string): Promise<undefined> {
  return withStore(ASSETS_STORE, 'readwrite', (store) => store.delete(id))
}
