type StorageValue = string | number | boolean | object | null

export async function getStorageValue<T extends StorageValue>(key: string): Promise<T | null> {
  const result = await chrome.storage.local.get(key)
  return (result[key] as T) ?? null
}

export async function setStorageValue<T extends StorageValue>(key: string, value: T): Promise<void> {
  await chrome.storage.local.set({ [key]: value })
}
