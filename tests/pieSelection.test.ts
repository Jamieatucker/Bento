import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  pieSelectionStorageKey,
  readPieSelection,
  writePieSelection,
} from '../src/lib/pieSelection'

function memoryStorage(): Storage {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    clear() {
      data.clear()
    },
    getItem(key: string) {
      return data.get(key) ?? null
    },
    key(index: number) {
      return [...data.keys()][index] ?? null
    },
    removeItem(key: string) {
      data.delete(key)
    },
    setItem(key: string, value: string) {
      data.set(key, value)
    },
  }
}

describe('pieSelection', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      value: memoryStorage(),
    })
  })

  afterEach(() => {
    sessionStorage.clear()
  })

  it('stores Digest and Subscriptions selections under separate keys', () => {
    writePieSelection('digest-subscriptions', 'rent')
    writePieSelection('subscriptions-spend', 'cloud')

    expect(pieSelectionStorageKey('digest-subscriptions')).toBe(
      'bento.pieSelection.digest-subscriptions',
    )
    expect(readPieSelection('digest-subscriptions')).toBe('rent')
    expect(readPieSelection('subscriptions-spend')).toBe('cloud')
  })

  it('clears a selection and ignores a missing persist key', () => {
    writePieSelection('digest-subscriptions', 'rent')
    writePieSelection('digest-subscriptions', null)

    expect(readPieSelection('digest-subscriptions')).toBeNull()
    expect(readPieSelection(undefined)).toBeNull()
  })
})
