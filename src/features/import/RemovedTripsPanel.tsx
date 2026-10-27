import { DangerButton } from '../../components/FormControls'
import { HudPanel } from '../../components/HudPanel'
import { removedTripsRepo } from '../../db/repositories'
import { useRemovedTrips } from '../../hooks/useFinanceLive'
import { nowIso } from '../../lib/id'
import { REMOVED_TRIP_KEEP_DAYS, removedTripExpiresOn } from '../../lib/removedTrips'

function downloadRemovedTrips(rows: ReturnType<typeof useRemovedTrips>): void {
  const blob = new Blob(
    [JSON.stringify({ exportedAt: nowIso(), removedTrips: rows }, null, 2) + '\n'],
    { type: 'application/json' },
  )
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `financetracker-removed-trips-${nowIso().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/** Trips the retention cleanup removed, restorable for 30 days. */
export function RemovedTripsPanel() {
  const rows = useRemovedTrips()

  return (
    <HudPanel
      title="Settings · Removed trips"
      subtitle={`Trips removed automatically are kept here for ${REMOVED_TRIP_KEEP_DAYS} days. Restore puts the trip back. Deleting a trip yourself does not land here. A full JSON snapshot also includes this list.`}
    >
      {rows.length === 0 ? (
        <p className="font-body text-lg text-mute">No removed trips to restore.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li
              key={row.id}
              data-testid={`removed-trip-${row.name}`}
              className="flex flex-wrap items-center justify-between gap-3 border-2 border-grey/40 bg-void px-4 py-3"
            >
              <div className="min-w-0">
                <p className="break-words font-display text-xl text-ink">{row.name}</p>
                <p className="font-body text-base text-mute">
                  {row.budget.startDate} → {row.budget.endDate} · restore until{' '}
                  {removedTripExpiresOn(row.removedAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="ft-btn ft-btn-primary"
                  onClick={() => void removedTripsRepo.restore(row.id)}
                >
                  Restore
                </button>
                <DangerButton label="Delete now" onClick={() => void removedTripsRepo.forget(row.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <button
        type="button"
        className="ft-btn mt-4 border-2 border-grey text-ink"
        disabled={rows.length === 0}
        onClick={() => downloadRemovedTrips(rows)}
      >
        Download removed trips .json
      </button>
    </HudPanel>
  )
}
