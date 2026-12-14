import { createJSONStorage } from 'zustand/middleware'

type AsyncStorage = {
  getItem: (name: string) => Promise<string | null>
  setItem: (name: string, value: string) => Promise<void>
  removeItem: (name: string) => Promise<void>
}

const chromeStorage: AsyncStorage = {
  async getItem(name) {
    const result = await chrome.storage.local.get(name)
    const value = result[name]
    return typeof value === 'string' ? value : null
  },
  async setItem(name, value) {
    await chrome.storage.local.set({ [name]: value })
  },
  async removeItem(name) {
    await chrome.storage.local.remove(name)
  },
}

export const chromeJsonStorage = createJSONStorage(() => chromeStorage)
