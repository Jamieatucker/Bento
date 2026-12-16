import { useEffect, useMemo, useState } from 'react'
import { PieChart } from '../../components/charts/PieChart'
import { HudPanel } from '../../components/HudPanel'
import {
  DangerButton,
  Field,
  FormShell,
  InlineDateField,
  SelectInput,
  TextArea,
  TextInput,
} from '../../components/FormControls'
import { SUBSCRIPTION_CATEGORY_NAMES, subscriptionsRepo } from '../../db/repositories'
import type { Subscription, SubscriptionCadence } from '../../db/types'
import { useCrudSubmit, useFormFields } from '../../hooks/useCrudForm'
import { useCategories, useSubscriptions } from '../../hooks/useFinanceLive'
import { todayIsoDate } from '../../lib/id'
import { formatMoney } from '../../lib/money'
import { monthlySubscriptionBurn, subscriptionChartSlices } from '../../lib/subscriptionBurn'

const CADENCES: SubscriptionCadence[] = ['weekly', 'biweekly', 'monthly', 'annually']

const INITIAL = {
  name: '',
  amount: '',
  cadence: 'monthly',
  categoryId: '',
  nextDueDate: todayIsoDate(),
  notes: '',
}

function fieldsFromSubscription(s: Subscription) {
  return {
    name: s.name,
    amount: String(s.amount),
    cadence: s.cadence,
    categoryId: s.categoryId ?? '',
    nextDueDate: s.nextDueDate,
    notes: s.notes,
  }
}

export function SubscriptionsPage() {
  const subscriptions = useSubscriptions()
  const categories = useCategories()
  const { values, setField, setValues, reset } = useFormFields({
    ...INITIAL,
    nextDueDate: todayIsoDate(),
  })
  const { error, busy, handleSubmit } = useCrudSubmit()
  const [editingId, setEditingId] = useState<string | null>(null)

  const burn = useMemo(() => monthlySubscriptionBurn(subscriptions), [subscriptions])
  const slices = useMemo(() => subscriptionChartSlices(subscriptions), [subscriptions])

  const preferred = SUBSCRIPTION_CATEGORY_NAMES.map((name) =>
    categories.find((c) => c.name === name),
  ).filter((c): c is NonNullable<typeof c> => Boolean(c))
  const extra = categories.filter(
    (c) => !SUBSCRIPTION_CATEGORY_NAMES.includes(c.name as (typeof SUBSCRIPTION_CATEGORY_NAMES)[number]),
  )

  useEffect(() => {
    if (!editingId) return
    document.getElementById('subscription-edit-details')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }, [editingId])

  function startEdit(s: Subscription) {
    setEditingId(s.id)
    setValues(fieldsFromSubscription(s))
  }

  function cancelEdit() {
    setEditingId(null)
    reset()
  }

  return (
    <div className="space-y-5">
      <HudPanel
        title="Subscription spend"
        subtitle="Active prices as a monthly-equivalent pie so mixed cadences compare fairly."
        actions={
          <p className="font-body text-lg text-shu">
            About {formatMoney(burn)}
            <span className="text-mute"> per month</span>
          </p>
        }
      >
        <PieChart
          slices={slices}
          title="Active subscription spend"
          totalLabel={`Total ${formatMoney(burn)} / month`}
          persistKey="subscriptions-spend"
        />
      </HudPanel>

      <HudPanel
        id="subscription-edit-details"
        title="Edit details"
        subtitle={
          editingId
            ? 'Saving writes this subscription in place. Cancel to start a new one instead.'
            : 'Add a recurring charge, or tap Edit on a row below to load it here.'
        }
      >
        <FormShell
          onSubmit={handleSubmit({
            failureMessage: 'Failed to save subscription',
            validate: () => {
              const value = Number(values.amount)
              if (!values.name.trim() || !Number.isFinite(value) || value < 0) {
                return 'Name and a non-negative amount are required.'
              }
              return null
            },
            onSubmit: async () => {
              await subscriptionsRepo.upsert({
                id: editingId ?? undefined,
                name: values.name.trim(),
                amount: Number(values.amount),
                cadence: values.cadence as SubscriptionCadence,
                categoryId: values.categoryId || null,
                nextDueDate: values.nextDueDate,
                notes: values.notes.trim(),
                active: true,
              })
            },
            onSuccess: () => {
              setEditingId(null)
              reset()
            },
          })}
          submitLabel={busy ? 'Saving…' : editingId ? 'Save changes' : 'Save subscription'}
        >
          <Field label="Name">
            <TextInput
              value={values.name}
              onChange={(e) => setField('name', e.target.value)}
              required
            />
          </Field>
          <Field label="Amount">
            <TextInput
              type="number"
              step="0.01"
              min="0"
              value={values.amount}
              onChange={(e) => setField('amount', e.target.value)}
              required
            />
          </Field>
          <Field label="Cadence">
            <SelectInput
              value={values.cadence}
              onChange={(e) => setField('cadence', e.target.value)}
            >
              {CADENCES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Category">
            <SelectInput
              value={values.categoryId}
              onChange={(e) => setField('categoryId', e.target.value)}
            >
              <option value="">— none —</option>
              {preferred.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              {extra.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Next due">
            <TextInput
              type="date"
              value={values.nextDueDate}
              onChange={(e) => setField('nextDueDate', e.target.value)}
              required
            />
          </Field>
          <Field label="Notes">
            <TextArea
              rows={2}
              value={values.notes}
              onChange={(e) => setField('notes', e.target.value)}
            />
          </Field>
        </FormShell>
        {editingId ? (
          <button type="button" className="ft-btn mt-3 border-2 border-grey text-mute" onClick={cancelEdit}>
            Cancel edit
          </button>
        ) : null}
        {error ? (
          <p className="mt-3 font-body text-lg text-danger" role="alert">
            Error: {error}
          </p>
        ) : null}
      </HudPanel>

      <HudPanel title="Your subscriptions" subtitle="Recurring charges tracked on this device — no bank login required.">
        <ul className="divide-y divide-wood/20 border-2 border-shu/30">
          {subscriptions.length === 0 ? (
            <li className="px-4 py-6 text-center font-body text-lg text-mute">
              No subscriptions yet. Add your first recurring charge above.
            </li>
          ) : (
            subscriptions.map((s) => {
              const cat = categories.find((c) => c.id === s.categoryId)
              const isEditing = editingId === s.id
              return (
                <li
                  key={s.id}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-display text-xl text-ink">
                      {s.name}
                      {isEditing ? <span className="ml-2 font-body text-base text-shu">editing</span> : null}
                    </p>
                    <p className="font-body text-lg text-mute">
                      {formatMoney(s.amount)} · {s.cadence}
                      {cat ? ` · ${cat.name}` : ''}
                      {!s.active ? ' · paused' : ''}
                    </p>
                    <div className="mt-3">
                      <InlineDateField
                        label="Next due"
                        value={s.nextDueDate}
                        onCommit={(next) =>
                          void subscriptionsRepo.update(s.id, { nextDueDate: next })
                        }
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="ft-btn ft-btn-primary" onClick={() => startEdit(s)}>
                      Edit
                    </button>
                    <DangerButton
                      onClick={() => {
                        if (editingId === s.id) cancelEdit()
                        void subscriptionsRepo.remove(s.id)
                      }}
                      label="Delete"
                    />
                  </div>
                </li>
              )
            })
          )}
        </ul>
      </HudPanel>
    </div>
  )
}

export { SubscriptionsPage as default }
