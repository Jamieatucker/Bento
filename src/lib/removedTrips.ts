import { addDaysIso } from './budgetPeriod'

/** How long an automatically removed trip can be restored. */
export const REMOVED_TRIP_KEEP_DAYS = 30

/** Last day a removed trip can be restored (the removal date plus 30). */
export function removedTripExpiresOn(removedAt: string, keepDays = REMOVED_TRIP_KEEP_DAYS): string {
  const day = removedAt.slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return ''
  return addDaysIso(day, Math.max(0, keepDays))
}

/** True once `today` is past the restore window. */
export function isRemovedTripExpired(
  removedAt: string,
  today: string,
  keepDays = REMOVED_TRIP_KEEP_DAYS,
): boolean {
  const expiresOn = removedTripExpiresOn(removedAt, keepDays)
  return expiresOn !== '' && today > expiresOn
}
