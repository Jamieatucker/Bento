import { addDaysIso } from './budgetPeriod'
import { todayIsoDate } from './id'

/** Full days a finished trip stays visible after its end date before it is removed. */
export const TRIP_RETENTION_DAYS = 2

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
