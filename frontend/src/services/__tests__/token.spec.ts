import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearToken, readToken, saveToken } from '../token'

function createStorage(): Storage {
  const data = new Map<string, string>()

  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key: string) => data.get(key) ?? null,
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    removeItem: (key: string) => {
      data.delete(key)
    },
    setItem: (key: string, value: string) => {
      data.set(key, value)
    },
  } as unknown as Storage
}

describe('token', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage())
    clearToken()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('saves, reads and clears the token', () => {
    expect(readToken()).toBeNull()

    saveToken('abc')
    expect(readToken()).toBe('abc')

    clearToken()
    expect(readToken()).toBeNull()
  })

  it('persists the token in the browser storage', () => {
    saveToken('abc')

    expect(localStorage.getItem('fintrack_token')).toBe('abc')
  })

  it('keeps the session in memory when the storage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    })

    saveToken('mem')
    expect(readToken()).toBe('mem')

    clearToken()
    expect(readToken()).toBeNull()
  })
})
