import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db/database'
import { budgetsRepo, purgeExpiredTripsSafely } from '../src/db/repositories'
import { requestPersistentStorage } from '../src/lib/storagePersist'
import {
  expiredTripIds,
  isTripExpired,
  loadTripRetentionDays,
  retentionCutoff,
  saveTripRetentionDays,
  TRIP_RETENTION_DAYS,
  tripKeptUntil,
} from '../src/lib/tripRetention'

const trip = (startDate: string, endDate: string) => ({ startDate, endDate })

describe('trip retention window', () => {
  it('keeps a trip for two full days after it ends', () => {
    expect(TRIP_RETENTION_DAYS).toBe(2)
    const t = trip('2026-10-15', '2026-10-20')
    expect(tripKeptUntil(t)).toBe('2026-10-22')
    expect(isTripExpired(t, '2026-10-20')).toBe(false)
    expect(isTripExpired(t, '2026-10-21')).toBe(false)
    expect(isTripExpired(t, '2026-10-22')).toBe(false)
    expect(isTripExpired(t, '2026-10-23')).toBe(true)
  })

  it('never expires in-progress or future trips, however long ago they were created', () => {
    expect(isTripExpired(trip('2026-01-01', '2026-12-31'), '2026-10-27')).toBe(false)
    expect(isTripExpired(trip('2027-03-01', '2027-03-05'), '2026-10-27')).toBe(false)
  })

  it('handles month and year boundaries and a single-day trip', () => {
    expect(tripKeptUntil(trip('2026-10-30', '2026-10-31'))).toBe('2026-11-02')
    expect(tripKeptUntil(trip('2026-12-30', '2026-12-31'))).toBe('2027-01-02')
    expect(tripKeptUntil(trip('2026-10-27', '2026-10-27'))).toBe('2026-10-29')
  })

  it('falls back to the start date when the end date is missing or before the start', () => {
    expect(tripKeptUntil(trip('2026-10-10', ''))).toBe('2026-10-12')
    expect(tripKeptUntil(trip('2026-10-10', '2026-10-01'))).toBe('2026-10-12')
  })

  it('never removes an undated row', () => {
    expect(tripKeptUntil(trip('', ''))).toBeNull()
    expect(isTripExpired(trip('', ''), '2030-01-01')).toBe(false)
  })

  it('cutoff is today minus the retention days, which is the endDate index bound', () => {
    expect(retentionCutoff('2026-10-23', 2)).toBe('2026-10-21')
    expect(retentionCutoff('2026-10-01', 2)).toBe('2026-09-29')
    expect(retentionCutoff('2026-10-27', 0)).toBe('2026-10-27')
  })

  it('loads and saves the Settings value, and rejects junk', () => {
    const store: Record<string, string> = {}
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => store[key] ?? null,
        setItem: (key: string, value: string) => {
          store[key] = value
        },
        removeItem: (key: string) => {
          delete store[key]
        },
      },
    })
    expect(loadTripRetentionDays()).toBe(TRIP_RETENTION_DAYS)
    saveTripRetentionDays(10)
    expect(loadTripRetentionDays()).toBe(10)
    saveTripRetentionDays(0)
    expect(loadTripRetentionDays()).toBe(0)
    saveTripRetentionDays(-1)
    expect(loadTripRetentionDays()).toBe(0)
    saveTripRetentionDays(1.5)
    expect(loadTripRetentionDays()).toBe(0)
    store['ft.tripRetention.v1'] = 'nope'
    expect(loadTripRetentionDays()).toBe(TRIP_RETENTION_DAYS)
  })

  it('lists only the expired ids', () => {
    const ids = expiredTripIds(
      [
        { id: 'old', ...trip('2026-10-01', '2026-10-05') },
        { id: 'grace', ...trip('2026-10-20', '2026-10-25') },
        { id: 'now', ...trip('2026-10-25', '2026-11-02') },
      ],
      '2026-10-27',
    )
    expect(ids).toEqual(['old'])
  })
})

describe('budgetsRepo.purgeExpired', () => {
  beforeEach(async () => {
    await db.open()
    await db.budgets.clear()
  })

  async function addTrip(name: string, startDate: string, endDate: string) {
    return budgetsRepo.upsert({
      name,
      limitAmount: 100,
      startDate,
      endDate,
      cashOnHand: 0,
      plannedItems: [],
      categoryId: null,
      period: null,
    })
  }

  it('deletes only trips past the two-day grace period and keeps the rest', async () => {
    await addTrip('Done long ago', '2026-10-01', '2026-10-05')
    await addTrip('Ended yesterday', '2026-10-20', '2026-10-26')
    await addTrip('In progress', '2026-10-25', '2026-11-02')
    await addTrip('Future', '2026-12-01', '2026-12-04')

    expect(await budgetsRepo.purgeExpired('2026-10-27', 2)).toBe(1)
    const names = (await budgetsRepo.list()).map((b) => b.name)
    expect(names).toEqual(['Ended yesterday', 'Future', 'In progress'])
  })

  it('is idempotent and safe to call repeatedly', async () => {
    await addTrip('In progress', '2026-10-25', '2026-11-02')
    expect(await purgeExpiredTripsSafely('2026-10-27')).toBe(0)
    expect(await purgeExpiredTripsSafely('2026-10-27')).toBe(0)
    expect(await db.budgets.count()).toBe(1)
    expect(await purgeExpiredTripsSafely('2026-11-05')).toBe(1)

    await addTrip('Recent', '2026-10-20', '2026-10-25')
    expect(await budgetsRepo.purgeExpired('2026-10-27', 10)).toBe(0)
    expect(await db.budgets.count()).toBe(1)
    expect(await budgetsRepo.purgeExpired('2026-10-27', 0)).toBe(1)
    expect(await db.budgets.count()).toBe(0)
  })
})

describe('requestPersistentStorage', () => {
  it('reports unsupported when the Storage API is missing', async () => {
    expect(await requestPersistentStorage(undefined)).toBe('unsupported')
  })

  it('does not re-request when storage is already persistent', async () => {
    let asked = 0
    const result = await requestPersistentStorage({
      persisted: async () => true,
      persist: async () => {
        asked += 1
        return true
      },
    })
    expect(result).toBe('persisted')
    expect(asked).toBe(0)
  })

  it('returns denied instead of throwing when the browser refuses or errors', async () => {
    expect(
      await requestPersistentStorage({ persisted: async () => false, persist: async () => false }),
    ).toBe('denied')
    expect(
      await requestPersistentStorage({
        persisted: async () => false,
        persist: async () => {
          throw new Error('nope')
        },
      }),
    ).toBe('denied')
  })
})
