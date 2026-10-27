import { addDaysIso } from './budgetPeriod'
import { todayIsoDate } from './id'

/** Default full days a finished trip stays visible after its end date. */
export const TRIP_RETENTION_DAYS = 2

/** Upper bound for the Settings control (10 years). */
export const TRIP_RETENTION_MAX = 3650

const RETENTION_KEY = 'ft.tripRetention.v1'

/**
 * Days from Settings, or the default when nothing valid is stored.
 * `0` keeps a trip through its end date and removes it the next day.
 */
export function loadTripRetentionDays(): number {
  if (typeof localStorage === 'undefined') return TRIP_RETENTION_DAYS
  try {
    const raw = localStorage.getItem(RETENTION_KEY)
    if (raw == null || raw === '') return TRIP_RETENTION_DAYS
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 0 || n > TRIP_RETENTION_MAX) return TRIP_RETENTION_DAYS
    return n
  } catch {
    return TRIP_RETENTION_DAYS
  }
}

export function saveTripRetentionDays(days: number): void {
  if (typeof localStorage === 'undefined') return
  if (!Number.isInteger(days) || days < 0 || days > TRIP_RETENTION_MAX) return
  localStorage.setItem(RETENTION_KEY, String(days))
}

/** Trips with `endDate` strictly before this day are past the retention window. */
export function retentionCutoff(today: string, retentionDays: number): string {
  const days = Number.isFinite(retentionDays) ? Math.max(0, Math.floor(retentionDays)) : TRIP_RETENTION_DAYS
  return addDaysIso(today, -days)
}

interface TripDates {
  startDate: string
  endDate: string
}

/**
 * Last calendar day the trip is kept (end date + retention). `null` when the
 * trip has no dates, so an undated row is never auto-removed.
 */
export function tripKeptUntil(trip: TripDates, retentionDays = TRIP_RETENTION_DAYS): string | null {
  const end = trip.endDate && trip.endDate >= trip.startDate ? trip.endDate : trip.startDate
  if (!end) return null
  return addDaysIso(end, Math.max(0, retentionDays))
}

/** True once `today` is past the kept-until day. In-progress and future trips are never expired. */
export function isTripExpired(
  trip: TripDates,
  today: string = todayIsoDate(),
  retentionDays = TRIP_RETENTION_DAYS,
): boolean {
  const keptUntil = tripKeptUntil(trip, retentionDays)
  return keptUntil !== null && today > keptUntil
}

export function expiredTripIds<T extends TripDates & { id: string }>(
  trips: T[],
  today: string = todayIsoDate(),
  retentionDays = TRIP_RETENTION_DAYS,
): string[] {
  return trips.filter((trip) => isTripExpired(trip, today, retentionDays)).map((trip) => trip.id)
}
