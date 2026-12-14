type TemplateRecord = {
  id: 'active'
  buffer: ArrayBuffer
  updatedAt: number
  name?: string
}

const DB_NAME = 'b2b_offer_extension'
const STORE_NAME = 'templates'
const ASSET_STORE_NAME = 'assets'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 3)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(ASSET_STORE_NAME)) {
        db.createObjectStore(ASSET_STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function getRecord(): Promise<TemplateRecord | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get('active')
    request.onsuccess = () => resolve(request.result ?? null)
    request.onerror = () => reject(request.error)
  })
}

export async function saveTemplate(buffer: ArrayBuffer, name?: string): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const record: TemplateRecord = {
      id: 'active',
      buffer,
      updatedAt: Date.now(),
      name,
    }
    const request = store.put(record)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

export async function clearTemplate(): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.delete('active')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

export async function getTemplateBuffer(): Promise<ArrayBuffer | null> {
  const record = await getRecord()
  return record?.buffer ?? null
}

export async function getTemplateUpdatedAt(): Promise<number | null> {
  const record = await getRecord()
  return record?.updatedAt ?? null
}

export async function getTemplateName(): Promise<string | null> {
  const record = await getRecord()
  return record?.name ?? null
}
