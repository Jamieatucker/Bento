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
import { useBudgets, useTransactions } from '../../hooks/useFinanceLive'
import { createId, todayIsoDate } from '../../lib/id'
import { formatMoney } from '../../lib/money'
import { tripSpend } from '../../lib/budgetSpend'
import {
  defaultPlannedItems,
  plannedSlices,
  plannedTotal,
  plannedVsCash,
  resolveTripLimit,
} from '../../lib/tripPlan'
import { loadTripRetentionDays, tripKeptUntil } from '../../lib/tripRetention'

function cloneItems(items: PlannedItem[]): PlannedItem[] {
  return items.map((item) => ({ ...item }))
}

export function BudgetsPage() {
  const budgets = useBudgets()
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

  const planned = useMemo(() => plannedTotal(items), [items])
  const slices = useMemo(() => plannedSlices(items), [items])
  const vsCash = useMemo(() => plannedVsCash(Number(values.cashOnHand), planned), [values.cashOnHand, planned])
  const limit = resolveTripLimit(Number(values.limitAmount), Number(values.cashOnHand), planned)

  const rows = useMemo(
    () =>
      budgets.map((b) => ({
        budget: b,
        spend: tripSpend(b, transactions),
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
      <HudPanel
        title="Trip planner"
        subtitle="Enter the money you have and what you expect to spend on rideshare, food, events, and the rest. The pie is the plan; the bar is plan versus cash."
      >
        <FormShell
          onSubmit={handleSubmit({
            failureMessage: 'Failed to save trip timeline',
            validate: () => {
              const cash = values.cashOnHand === '' ? 0 : Number(values.cashOnHand)
              if (!values.name.trim()) return 'A trip name is required.'
              if (!Number.isFinite(cash) || cash < 0) return 'Cash on hand cannot be negative.'
              if (limit <= 0) {
                return 'Set a trip limit, the money you have, or Planned Expenses amounts.'
              }
              if (!values.startDate || !values.endDate) return 'Start and end dates are required.'
              if (values.endDate < values.startDate) return 'End date must be on or after the start date.'
              return null
            },
            onSubmit: async () => {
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
          <Field label="Trip limit" hint="Leave blank to use the trip cash above, or the Planned Expenses total.">
            <TextInput
              type="number"
              step="0.01"
              min="0.01"
              value={values.limitAmount}
              onChange={(e) => setField('limitAmount', e.target.value)}
              placeholder={limit > 0 ? String(limit) : '0.00'}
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
            <p className="font-body text-base font-semibold tracking-wide text-shu">
              Planned Expenses
            </p>
            <p className="font-body text-base text-mute">
              Money you expect to spend, or already spent, on this trip. It counts toward the trip
              limit in the Budget Timeline bar. Check Already logged when that purchase is also a
              transaction, so the bar does not count it twice. It still shows in the plan pie.
            </p>
            {items.map((item) => (
              <div key={item.id} className="grid gap-3 sm:grid-cols-[1fr_8rem_auto_auto] sm:items-center">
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
                <label className="flex min-h-11 items-center gap-2 font-body text-base text-ink">
                  <input
                    type="checkbox"
                    className="size-5 accent-shu"
                    checked={item.logged === true}
                    aria-label={`Already logged: ${item.label || 'planned category'}`}
                    onChange={(e) => setItem(item.id, { logged: e.target.checked })}
                  />
                  Already logged
                </label>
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
              Add planned expense
            </button>
          </div>
          <div className="sm:col-span-2 space-y-5">
            <PieChart
              slices={slices}
              title="Planned Expenses"
              emptyMessage="Enter planned amounts for rideshare, food, events, and the rest to see the pie."
              totalLabel={`Planned ${formatMoney(planned)}`}
              persistKey="budget-plan-draft"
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
        subtitle="Each timeline is a trip window. Planned Expenses plus expense transactions dated between the start and end fill the bar toward the limit."
      >
        <ul className="space-y-3">
          {rows.length === 0 ? (
            <li className="border-2 border-grey/40 px-4 py-6 text-center font-body text-lg text-mute">
              No trip timelines yet. Plan a trip above and save it.
            </li>
          ) : (
            rows.map(({ budget: b, spend }) => (
              <li
                key={b.id}
                data-testid={`trip-timeline-${b.name}`}
                className="border-2 border-shu/30 bg-void p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 max-w-full flex-1">
                    <p className="break-words font-display text-xl text-ink">
                      {b.name}
                      {editingId === b.id ? (
                        <span className="ml-2 font-body text-base text-shu">editing</span>
                      ) : null}
                    </p>
                    <p className="font-body text-lg text-mute">
                      {b.startDate} → {b.endDate}
                      {b.cashOnHand > 0 ? ` · cash ${formatMoney(b.cashOnHand)}` : ''}
                    </p>
                    {tripKeptUntil(b, loadTripRetentionDays()) ? (
                      <p className="font-body text-base text-mute">
                        Kept until {tripKeptUntil(b, loadTripRetentionDays())}, then removed
                        automatically.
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
                    spent={spend.spent}
                    limit={b.limitAmount}
                    label={`${b.name} spent ${formatMoney(spend.spent)} of ${formatMoney(b.limitAmount)}`}
                    testId={`trip-progress-${b.name}`}
                  />
                  <p className="mt-2 font-body text-base text-mute">
                    Planned Expenses {formatMoney(spend.planned)} + logged transactions{' '}
                    {formatMoney(spend.logged)}
                    {spend.alreadyLogged > 0
                      ? ` · ${formatMoney(spend.alreadyLogged)} already logged, not counted again`
                      : ''}
                  </p>
                </div>
                {plannedSlices(b.plannedItems).length > 0 ? (
                  <div className="mt-5">
                    <PieChart
                      slices={plannedSlices(b.plannedItems)}
                      title={`${b.name} Planned Expenses`}
                      totalLabel={`Planned ${formatMoney(plannedTotal(b.plannedItems))}`}
                      persistKey={`budget-plan-${b.id}`}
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
