import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db/database'
import { budgetsRepo, removedTripsRepo } from '../src/db/repositories'
import type { Budget } from '../src/db/types'
import { buildBackup, restoreBackup } from '../src/lib/backup'
import { isRemovedTripExpired, removedTripExpiresOn } from '../src/lib/removedTrips'

function budget(partial: Partial<Budget> & Pick<Budget, 'id' | 'name'>): Budget {
  return {
    limitAmount: 100,
    startDate: '2026-09-01',
    endDate: '2026-09-05',
    cashOnHand: 0,
    plannedItems: [],
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
    categoryId: null,
    period: null,
    ...partial,
  }
}

describe('removed trip restore window', () => {
  it('lasts 30 days after the removal date', () => {
    expect(removedTripExpiresOn('2026-09-27T18:00:00.000Z')).toBe('2026-10-27')
    expect(isRemovedTripExpired('2026-09-27T18:00:00.000Z', '2026-10-27')).toBe(false)
    expect(isRemovedTripExpired('2026-09-27T18:00:00.000Z', '2026-10-28')).toBe(true)
    expect(removedTripExpiresOn('not-a-date')).toBe('')
    expect(isRemovedTripExpired('not-a-date', '2026-10-28')).toBe(false)
  })
})

describe('budgetsRepo.purgeExpired archive', () => {
  beforeEach(async () => {
    await db.open()
    await db.transaction('rw', db.budgets, db.removedTrips, async () => {
      await db.budgets.clear()
      await db.removedTrips.clear()
    })
  })

  async function addTrip(name: string, startDate: string, endDate: string) {
    return budgetsRepo.upsert({
      name,
      limitAmount: 80,
      startDate,
      endDate,
      cashOnHand: 0,
      plannedItems: [{ id: 'food', label: 'Food', amount: 20 }],
      categoryId: null,
      period: null,
    })
  }

  it('archives an expired trip and restores it with its plan intact', async () => {
    await addTrip('Hawaii', '2026-10-01', '2026-10-05')
    await addTrip('Still going', '2026-10-20', '2026-11-02')

    expect(await budgetsRepo.purgeExpired('2026-10-27', 2)).toBe(1)
    expect((await budgetsRepo.list()).map((b) => b.name)).toEqual(['Still going'])

    const archived = await removedTripsRepo.list()
    expect(archived.map((row) => row.name)).toEqual(['Hawaii'])
    expect(archived[0].budget.plannedItems[0].label).toBe('Food')

    await removedTripsRepo.restore(archived[0].id)
    const names = (await budgetsRepo.list()).map((b) => b.name)
    expect(names).toEqual(['Hawaii', 'Still going'])
    expect(await db.removedTrips.count()).toBe(0)
  })

  it('does not archive a trip the user deletes', async () => {
    const id = await addTrip('Mine', '2026-10-01', '2026-10-05')
    await budgetsRepo.remove(id)
    expect(await db.removedTrips.count()).toBe(0)
    expect(await budgetsRepo.purgeExpired('2026-10-27', 2)).toBe(0)
  })

  it('forgets archive rows once 30 days have passed, and keeps newer ones', async () => {
    await db.removedTrips.bulkPut([
      {
        id: 'old',
        name: 'Old',
        removedAt: '2026-09-01T00:00:00.000Z',
        budget: budget({ id: 'old', name: 'Old' }),
      },
      {
        id: 'new',
        name: 'New',
        removedAt: '2026-10-20T00:00:00.000Z',
        budget: budget({ id: 'new', name: 'New', startDate: '2026-10-01', endDate: '2026-10-10' }),
      },
    ])

    expect(await budgetsRepo.purgeExpired('2026-10-27', 2)).toBe(0)
    const left = await removedTripsRepo.list()
    expect(left.map((row) => row.name)).toEqual(['New'])

    await removedTripsRepo.forget('new')
    expect(await db.removedTrips.count()).toBe(0)
  })

  it('round-trips the bin through a JSON snapshot and leaves it alone for older backups', async () => {
    await addTrip('Hawaii', '2026-10-01', '2026-10-05')
    await budgetsRepo.purgeExpired('2026-10-27', 2)
    const snapshot = await buildBackup()
    expect(snapshot.removedTrips).toHaveLength(1)

    await removedTripsRepo.forget(snapshot.removedTrips![0].id)
    expect(await db.removedTrips.count()).toBe(0)
    await restoreBackup(snapshot)
    expect((await removedTripsRepo.list()).map((row) => row.name)).toEqual(['Hawaii'])

    const legacy = { ...snapshot, removedTrips: undefined }
    await restoreBackup(legacy)
    expect(await db.removedTrips.count()).toBe(1)

    await restoreBackup({ ...snapshot, removedTrips: [] })
    expect(await db.removedTrips.count()).toBe(0)
  })
})
