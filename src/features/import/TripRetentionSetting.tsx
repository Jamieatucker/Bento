import { useState } from 'react'
import { Field, TextInput } from '../../components/FormControls'
import { HudPanel } from '../../components/HudPanel'
import { purgeExpiredTripsSafely } from '../../db/repositories'
import {
  TRIP_RETENTION_MAX,
  loadTripRetentionDays,
  saveTripRetentionDays,
} from '../../lib/tripRetention'

/** How long finished trips stay, stored in localStorage and applied on blur. */
export function TripRetentionSetting() {
  const [days, setDays] = useState(() => String(loadTripRetentionDays()))
  const [note, setNote] = useState<string | null>(null)

  async function commit() {
    const n = Number(days)
    if (!Number.isInteger(n) || n < 0 || n > TRIP_RETENTION_MAX) {
      setDays(String(loadTripRetentionDays()))
      setNote(`Enter a whole number from 0 to ${TRIP_RETENTION_MAX}.`)
      return
    }
    saveTripRetentionDays(n)
    const removed = await purgeExpiredTripsSafely()
    setNote(
      removed > 0
        ? `Saved. Removed ${removed} finished trip${removed === 1 ? '' : 's'}.`
        : 'Saved.',
    )
  }

  return (
    <HudPanel
      title="Settings · Finished trips"
      subtitle="Trips stay until you delete them, or until this many days after the end date. 0 removes a trip the day after it ends. The default is 2."
    >
      <form
        className="max-w-xs"
        onSubmit={(e) => {
          e.preventDefault()
          void commit()
        }}
      >
        <Field label="Days to keep a finished trip">
          <TextInput
            type="number"
            inputMode="numeric"
            min={0}
            max={TRIP_RETENTION_MAX}
            step={1}
            value={days}
            aria-label="Days to keep a finished trip"
            onChange={(e) => setDays(e.target.value)}
            onBlur={() => void commit()}
          />
        </Field>
        <button type="submit" className="ft-btn ft-btn-primary mt-4">
          Save
        </button>
      </form>
      {note ? (
        <p className="mt-3 font-body text-lg text-cyan" role="status">
          {note}
        </p>
      ) : null}
    </HudPanel>
  )
}
