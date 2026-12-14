const DB_NAME = 'b2b_offer_extension'
const STORE_NAME = 'assets'

type LogoRecord = {
  id: 'logo'
  buffer: ArrayBuffer
  mime: string
  updatedAt: number
  name?: string
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 3)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function getRecord(): Promise<LogoRecord | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get('logo')
    request.onsuccess = () => resolve(request.result ?? null)
    request.onerror = () => reject(request.error)
  })
}

export async function saveLogo(buffer: ArrayBuffer, mime: string, name?: string): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const record: LogoRecord = {
      id: 'logo',
      buffer,
      mime,
      updatedAt: Date.now(),
      name,
    }
    const request = store.put(record)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

export async function clearLogo(): Promise<void> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.delete('logo')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

export async function getLogoRecord(): Promise<LogoRecord | null> {
  return getRecord()
}

export async function getLogoUpdatedAt(): Promise<number | null> {
  const record = await getRecord()
  return record?.updatedAt ?? null
}

export async function getLogoName(): Promise<string | null> {
  const record = await getRecord()
  return record?.name ?? null
}

export async function getLogoPayload(): Promise<{ buffer: ArrayBuffer; mime: string } | null> {
  const record = await getRecord()
  if (!record) return null
  return { buffer: record.buffer, mime: record.mime }
}
