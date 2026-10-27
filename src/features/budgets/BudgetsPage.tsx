import { useMemo, useState } from 'react'
import { PieChart } from '../../components/charts/PieChart'
import { ProgressBar } from '../../components/charts/ProgressBar'
import { HudPanel } from '../../components/HudPanel'
import {
  DangerButton,
  Field,
  FormShell,
  InlineDateField,
  TextInput,
} from '../../components/FormControls'
import { budgetsRepo } from '../../db/repositories'
import type { Budget, PlannedItem } from '../../db/types'
import { useCrudSubmit, useFormFields } from '../../hooks/useCrudForm'
import { useBudgets, useSubscriptions, useTransactions } from '../../hooks/useFinanceLive'
import { createId, todayIsoDate } from '../../lib/id'
import { formatMoney } from '../../lib/money'
import { monthlySubscriptionBurn } from '../../lib/subscriptionBurn'
import { spentInTimeline } from '../../lib/budgetSpend'
import { defaultPlannedItems, plannedSlices, plannedTotal, plannedVsCash } from '../../lib/tripPlan'
import { tripKeptUntil } from '../../lib/tripRetention'
import { CashPlanPanel } from './CashPlanPanel'

function cloneItems(items: PlannedItem[]): PlannedItem[] {
  return items.map((item) => ({ ...item }))
}

export function BudgetsPage() {
  const budgets = useBudgets()
  const subscriptions = useSubscriptions()
  const transactions = useTransactions('asc')
  const { values, setField, setValues, reset } = useFormFields({
    name: '',
    limitAmount: '',
    cashOnHand: '',
    startDate: todayIsoDate(),
    endDate: todayIsoDate(),
  })
  const { error, busy, handleSubmit } = useCrudSubmit()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [items, setItems] = useState<PlannedItem[]>(() => defaultPlannedItems())

  const subscriptionBurn = useMemo(() => monthlySubscriptionBurn(subscriptions), [subscriptions])
  const planned = useMemo(() => plannedTotal(items), [items])
  const slices = useMemo(() => plannedSlices(items), [items])
  const vsCash = useMemo(() => plannedVsCash(Number(values.cashOnHand), planned), [values.cashOnHand, planned])

  const rows = useMemo(
    () =>
      budgets.map((b) => ({
        budget: b,
        spent: spentInTimeline(b, transactions),
      })),
    [budgets, transactions],
  )

  function setItem(id: string, patch: Partial<PlannedItem>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  function startEdit(b: Budget) {
    setEditingId(b.id)
    setValues({
      name: b.name,
      limitAmount: String(b.limitAmount),
      cashOnHand: b.cashOnHand ? String(b.cashOnHand) : '',
      startDate: b.startDate,
      endDate: b.endDate,
    })
    setItems(b.plannedItems.length > 0 ? cloneItems(b.plannedItems) : defaultPlannedItems())
  }

  function cancelEdit() {
    setEditingId(null)
    reset()
    setItems(defaultPlannedItems())
  }

  return (
    <div className="space-y-5">
      <CashPlanPanel budgets={budgets} monthlySubscriptionBurn={subscriptionBurn} />

      <HudPanel
        title="Trip planner"
        subtitle="Enter the money you have and what you expect to spend on rideshare, food, events, and the rest. The pie is the plan; the bar is plan versus cash."
      >
        <FormShell
          onSubmit={handleSubmit({
            failureMessage: 'Failed to save trip timeline',
            validate: () => {
              const cash = values.cashOnHand === '' ? 0 : Number(values.cashOnHand)
              const typedLimit = Number(values.limitAmount)
              const limit = Number.isFinite(typedLimit) && typedLimit > 0 ? typedLimit : planned
              if (!values.name.trim()) return 'A trip name is required.'
              if (!Number.isFinite(cash) || cash < 0) return 'Cash on hand cannot be negative.'
              if (!Number.isFinite(limit) || limit <= 0) {
                return 'Set a positive limit or enter planned spend amounts.'
              }
              if (!values.startDate || !values.endDate) return 'Start and end dates are required.'
              if (values.endDate < values.startDate) return 'End date must be on or after the start date.'
              return null
            },
            onSubmit: async () => {
              const typedLimit = Number(values.limitAmount)
              const limit = Number.isFinite(typedLimit) && typedLimit > 0 ? typedLimit : planned
              await budgetsRepo.upsert({
                id: editingId ?? undefined,
                name: values.name.trim(),
                limitAmount: limit,
                startDate: values.startDate,
                endDate: values.endDate,
                cashOnHand: values.cashOnHand === '' ? 0 : Number(values.cashOnHand),
                plannedItems: items.filter((item) => item.label.trim()),
                categoryId: null,
                period: null,
              })
            },
            onSuccess: () => {
              setEditingId(null)
              reset()
              setItems(defaultPlannedItems())
            },
          })}
          submitLabel={busy ? 'Saving…' : editingId ? 'Save timeline changes' : 'Save as budget timeline'}
        >
          <Field label="Trip name">
            <TextInput
              value={values.name}
              onChange={(e) => setField('name', e.target.value)}
              required
            />
          </Field>
          <Field label="Money I have" hint="Total cash set aside for this trip.">
            <TextInput
              type="number"
              step="0.01"
              min="0"
              value={values.cashOnHand}
              onChange={(e) => setField('cashOnHand', e.target.value)}
              placeholder="0.00"
            />
          </Field>
          <Field label="Trip limit" hint="Leave blank to use the planned total.">
            <TextInput
              type="number"
              step="0.01"
              min="0.01"
              value={values.limitAmount}
              onChange={(e) => setField('limitAmount', e.target.value)}
              placeholder={planned > 0 ? String(planned) : '0.00'}
            />
          </Field>
          <Field label="Start date">
            <TextInput
              type="date"
              value={values.startDate}
              onChange={(e) => setField('startDate', e.target.value)}
              required
            />
          </Field>
          <Field label="End date">
            <TextInput
              type="date"
              value={values.endDate}
              onChange={(e) => setField('endDate', e.target.value)}
              required
            />
          </Field>
          <div className="sm:col-span-2 space-y-3">
            <p className="font-body text-base font-semibold tracking-wide text-cyan">
              Planned trip spend
            </p>
            {items.map((item) => (
              <div key={item.id} className="grid gap-3 sm:grid-cols-[1fr_8rem_auto]">
                <TextInput
                  aria-label="Planned category"
                  value={item.label}
                  onChange={(e) => setItem(item.id, { label: e.target.value })}
                />
                <TextInput
                  type="number"
                  step="0.01"
                  min="0"
                  aria-label={`Amount for ${item.label || 'planned category'}`}
                  value={item.amount ? String(item.amount) : ''}
                  onChange={(e) => setItem(item.id, { amount: Number(e.target.value) || 0 })}
                />
                <button
                  type="button"
                  className="ft-btn border-2 border-grey text-mute"
                  onClick={() => setItems((current) => current.filter((row) => row.id !== item.id))}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              className="ft-btn border-2 border-grey text-ink"
              onClick={() =>
                setItems((current) => [...current, { id: createId(), label: '', amount: 0 }])
              }
            >
              Add planned spend
            </button>
          </div>
          <div className="sm:col-span-2 space-y-5">
            <PieChart
              slices={slices}
              title="Planned trip spend"
              emptyMessage="Enter planned amounts for rideshare, food, events, and the rest to see the pie."
              totalLabel={`Planned ${formatMoney(planned)}`}
            />
            <ProgressBar
              spent={vsCash.planned}
              limit={vsCash.cash > 0 ? vsCash.cash : vsCash.planned || 1}
              label={`Planned ${formatMoney(vsCash.planned)} of ${formatMoney(vsCash.cash)} cash`}
            />
            <p className="font-body text-lg text-ink">
              {vsCash.cash > 0
                ? vsCash.over
                  ? `Plan is ${formatMoney(vsCash.planned - vsCash.cash)} over the cash you have.`
                  : `${formatMoney(vsCash.leftover)} left of your cash after this plan.`
                : 'Add cash on hand to compare the plan against money you actually have.'}
            </p>
          </div>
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

      <HudPanel
        title="Budget Timeline"
        subtitle="Each timeline is a trip window. Expense transactions dated between the start and end fill the bar toward the limit."
      >
        <ul className="space-y-3">
          {rows.length === 0 ? (
            <li className="border-2 border-grey/40 px-4 py-6 text-center font-body text-lg text-mute">
              No trip timelines yet. Plan a trip above and save it.
            </li>
          ) : (
            rows.map(({ budget: b, spent }) => (
              <li
                key={b.id}
                data-testid={`trip-timeline-${b.name}`}
                className="border-2 border-cyan/30 bg-void p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 max-w-full flex-1">
                    <p className="break-words font-display text-xl text-ink">
                      {b.name}
                      {editingId === b.id ? (
                        <span className="ml-2 font-body text-base text-cyan">editing</span>
                      ) : null}
                    </p>
                    <p className="font-body text-lg text-mute">
                      {b.startDate} → {b.endDate}
                      {b.cashOnHand > 0 ? ` · cash ${formatMoney(b.cashOnHand)}` : ''}
                    </p>
                    {tripKeptUntil(b) ? (
                      <p className="font-body text-base text-mute">
                        Kept until {tripKeptUntil(b)}, then removed automatically.
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-4">
                      <InlineDateField
                        label="Start date"
                        value={b.startDate}
                        onCommit={(next) =>
                          void budgetsRepo.update(b.id, {
                            startDate: next,
                            endDate: b.endDate < next ? next : b.endDate,
                          })
                        }
                      />
                      <InlineDateField
                        label="End date"
                        value={b.endDate}
                        onCommit={(next) =>
                          void budgetsRepo.update(b.id, {
                            endDate: next < b.startDate ? b.startDate : next,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button type="button" className="ft-btn ft-btn-primary" onClick={() => startEdit(b)}>
                      Edit
                    </button>
                    <DangerButton
                      onClick={() => {
                        if (editingId === b.id) cancelEdit()
                        void budgetsRepo.remove(b.id)
                      }}
                      label="Delete"
                    />
                  </div>
                </div>
                <div className="mt-4">
                  <ProgressBar
                    spent={spent}
                    limit={b.limitAmount}
                    label={`${b.name} spent ${formatMoney(spent)} of ${formatMoney(b.limitAmount)}`}
                    testId={`trip-progress-${b.name}`}
                  />
                </div>
                {plannedSlices(b.plannedItems).length > 0 ? (
                  <div className="mt-5">
                    <PieChart
                      slices={plannedSlices(b.plannedItems)}
                      title={`${b.name} planned spend`}
                      totalLabel={`Planned ${formatMoney(plannedTotal(b.plannedItems))}`}
                    />
                  </div>
                ) : null}
              </li>
            ))
          )}
        </ul>
      </HudPanel>
    </div>
  )
}

export { BudgetsPage as default }
