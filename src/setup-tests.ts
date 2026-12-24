import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

// Node 25+ définit globalement localStorage/sessionStorage qui retournent undefined
// Vitest jsdom ne les écrase pas, il faut donc récupérer manuellement le Storage de jsdom
const dom = (globalThis as { jsdom?: { window?: { localStorage?: Storage; sessionStorage?: Storage } } }).jsdom

if (dom?.window) {
  for (const key of ['localStorage', 'sessionStorage'] as const) {
    const storage = dom.window[key]
    if (storage) {
      Object.defineProperty(globalThis, key, {
        configurable: true,
        enumerable: true,
        get: () => storage,
      })
    }
  }
}

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
})