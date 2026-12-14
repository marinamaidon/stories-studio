import type { StoryDocument } from './model'

const DATABASE_NAME = 'stories-studio'
const DATABASE_VERSION = 3
const PROJECTS_STORE = 'projects'
const ASSETS_STORE = 'assets'
const DRAFT_STORE = 'draft'
const SETTINGS_STORE = 'settings'
const LEGACY_PROJECTS_CLEARED_KEY = 'legacy-projects-cleared-v1'

interface DraftRecord {
  key: 'current'
  document: StoryDocument
  savedAt: string
}

let databasePromise: Promise<IDBDatabase> | null = null

function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise

  const attempt = new Promise<IDBDatabase>((resolve, reject) => {
    try {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('Браузер не поддерживает локальное хранилище'))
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
        if (!database.objectStoreNames.contains(DRAFT_STORE)) {
          database.createObjectStore(DRAFT_STORE, { keyPath: 'key' })
        }
        if (!database.objectStoreNames.contains(SETTINGS_STORE)) {
          database.createObjectStore(SETTINGS_STORE, { keyPath: 'key' })
        }
      }

      request.onsuccess = () => {
        const database = request.result
        database.onversionchange = () => database.close()
        resolve(database)
      }
      request.onerror = () => reject(request.error ?? new Error('Не удалось открыть хранилище проектов'))
    } catch (error) {
      reject(error)
    }
  })

  databasePromise = attempt.catch((error: unknown) => {
    databasePromise = null
    throw error
  })

  return databasePromise
}

function putRecord(store: IDBObjectStore, value: unknown, key: IDBValidKey): IDBRequest<IDBValidKey> {
  // Поддерживаем обе схемы IndexedDB: с ключом внутри записи и с отдельным ключом.
  return store.keyPath === null ? store.put(value, key) : store.put(value)
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Ошибка хранилища'))
  })
}

export async function clearLegacyProjectsOnce(): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction([PROJECTS_STORE, SETTINGS_STORE], 'readwrite')
  const settings = transaction.objectStore(SETTINGS_STORE)
  const marker = settings.get(LEGACY_PROJECTS_CLEARED_KEY)
  marker.onsuccess = () => {
    if (marker.result) return
    transaction.objectStore(PROJECTS_STORE).clear()
    putRecord(settings, { key: LEGACY_PROJECTS_CLEARED_KEY, value: true }, LEGACY_PROJECTS_CLEARED_KEY)
  }
  await transactionDone(transaction)
}

export async function saveDraft(document: StoryDocument): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction(DRAFT_STORE, 'readwrite')
  putRecord(transaction.objectStore(DRAFT_STORE), {
    key: 'current',
    document,
    savedAt: new Date().toISOString(),
  } satisfies DraftRecord, 'current')
  await transactionDone(transaction)
}

export async function loadDraft(): Promise<StoryDocument | null> {
  const database = await openDatabase()
  const record = await requestResult<DraftRecord | undefined>(
    database.transaction(DRAFT_STORE, 'readonly').objectStore(DRAFT_STORE).get('current'),
  )
  return record?.document ?? null
}

export async function clearDraft(): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction(DRAFT_STORE, 'readwrite')
  transaction.objectStore(DRAFT_STORE).delete('current')
  await transactionDone(transaction)
}

export async function saveProject(document: StoryDocument): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction(PROJECTS_STORE, 'readwrite')
  putRecord(transaction.objectStore(PROJECTS_STORE), document, document.id)
  await transactionDone(transaction)
}

export async function loadProject(id: string): Promise<StoryDocument | null> {
  const database = await openDatabase()
  const document = await requestResult<StoryDocument | undefined>(
    database.transaction(PROJECTS_STORE, 'readonly').objectStore(PROJECTS_STORE).get(id),
  )
  return document ?? null
}

export async function listProjects(): Promise<StoryDocument[]> {
  const database = await openDatabase()
  const documents = await requestResult<StoryDocument[]>(
    database.transaction(PROJECTS_STORE, 'readonly').objectStore(PROJECTS_STORE).getAll(),
  )
  return documents.sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))
}

export async function deleteProject(id: string): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction(PROJECTS_STORE, 'readwrite')
  transaction.objectStore(PROJECTS_STORE).delete(id)
  await transactionDone(transaction)
}

export async function savePhotoAsset(id: string, file: Blob): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction(ASSETS_STORE, 'readwrite')
  putRecord(transaction.objectStore(ASSETS_STORE), { id, file }, id)
  await transactionDone(transaction)
}

export async function loadPhotoAsset(id: string): Promise<Blob | null> {
  const database = await openDatabase()
  const record = await requestResult<{ id: string; file: Blob } | undefined>(
    database.transaction(ASSETS_STORE, 'readonly').objectStore(ASSETS_STORE).get(id),
  )
  return record?.file ?? null
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Ошибка сохранения'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Сохранение отменено'))
  })
}
