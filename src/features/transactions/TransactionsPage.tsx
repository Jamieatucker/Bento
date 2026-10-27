import { useEffect, useRef, useState } from 'react'
import { HudPanel } from '../../components/HudPanel'
import { Toast } from '../../components/Toast'
import {
  DangerButton,
  Field,
  FormShell,
  InlineDateField,
  SelectInput,
  TextInput,
} from '../../components/FormControls'
import { transactionsRepo } from '../../db/repositories'
import type { TransactionType } from '../../db/types'
import { useCrudSubmit, useFormFields } from '../../hooks/useCrudForm'
import {
  useBudgets,
  useCategories,
  useSubscriptions,
  useTransactions,
} from '../../hooks/useFinanceLive'
import {
  TRIP_TOAST_MS,
  describeTripMatch,
  timelinesForDate,
} from '../../lib/budgetSpend'
import { todayIsoDate } from '../../lib/id'
import { formatMoney } from '../../lib/money'

export function TransactionsPage() {
  const transactions = useTransactions('desc')
  const categories = useCategories()
  const subscriptions = useSubscriptions()
  const budgets = useBudgets()
  const { values, setField, reset } = useFormFields({
    date: todayIsoDate(),
    description: '',
    amount: '',
    type: 'expense',
    categoryId: '',
    subscriptionId: '',
  })
  const { error, busy, handleSubmit } = useCrudSubmit()
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current)
    }
  }, [])

  function announceTripMatch(date: string) {
    const message = describeTripMatch(timelinesForDate(budgets, date))
    if (!message) return
    setToast(message)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), TRIP_TOAST_MS)
  }

  return (
    <HudPanel
      title="Transactions"
      subtitle="Ledger entries with optional category and subscription links."
    >
      <FormShell
        onSubmit={handleSubmit({
          failureMessage: 'Failed to save transaction',
          validate: () => {
            const value = Number(values.amount)
            if (!values.description.trim() || !Number.isFinite(value) || value <= 0) {
              return 'Description and a positive amount are required.'
            }
            return null
          },
          onSubmit: async () => {
            await transactionsRepo.upsert({
              date: values.date,
              description: values.description.trim(),
              amount: Number(values.amount),
              type: values.type as TransactionType,
              categoryId: values.categoryId || null,
              subscriptionId: values.subscriptionId || null,
            })
          },
            onSuccess: () => {
              announceTripMatch(values.date)
              reset(['description', 'amount'])
            },
          })}
          submitLabel={busy ? 'Saving…' : 'Commit transaction'}
        >
        <Field label="Date">
          <TextInput
            type="date"
            value={values.date}
            onChange={(e) => setField('date', e.target.value)}
            required
          />
        </Field>
        <Field label="Description">
          <TextInput
            value={values.description}
            onChange={(e) => setField('description', e.target.value)}
            required
          />
        </Field>
        <Field label="Amount">
          <TextInput
            type="number"
            step="0.01"
            min="0.01"
            value={values.amount}
            onChange={(e) => setField('amount', e.target.value)}
            required
          />
        </Field>
        <Field label="Type">
          <SelectInput
            value={values.type}
            onChange={(e) => setField('type', e.target.value)}
          >
            <option value="expense">expense</option>
            <option value="income">income</option>
          </SelectInput>
        </Field>
        <Field label="Category">
          <SelectInput
            value={values.categoryId}
            onChange={(e) => setField('categoryId', e.target.value)}
          >
            <option value="">— none —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="Subscription">
          <SelectInput
            value={values.subscriptionId}
            onChange={(e) => setField('subscriptionId', e.target.value)}
          >
            <option value="">— none —</option>
            {subscriptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </SelectInput>
        </Field>
      </FormShell>
      {error ? (
        <p className="mt-3 font-body text-lg text-danger" role="alert">
          Error: {error}
        </p>
      ) : null}

      <div className="mt-5 overflow-x-auto border-2 border-cyan/30">
        <table className="w-full min-w-[36rem] text-left font-body text-lg">
          <thead className="bg-cyan/10 text-cyan">
            <tr>
              <th className="px-3 py-3 font-semibold">Date</th>
              <th className="px-3 py-3 font-semibold">Description</th>
              <th className="px-3 py-3 font-semibold">Type</th>
              <th className="px-3 py-3 font-semibold">Amount</th>
              <th className="px-3 py-3 font-semibold">Links</th>
              <th className="px-3 py-3 font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center font-body text-lg text-mute">
                  No transactions yet. Add one above or use Settings to import a spreadsheet.
                </td>
              </tr>
            ) : (
              transactions.map((t) => {
                const cat = categories.find((c) => c.id === t.categoryId)
                const sub = subscriptions.find((s) => s.id === t.subscriptionId)
                return (
                  <tr key={t.id} className="border-t border-cyan/20 text-ink">
                    <td className="px-3 py-3 text-mute">
                      <InlineDateField
                        label={`Date for ${t.description}`}
                        hideLabel
                        value={t.date}
                        onCommit={(next) => {
                          void transactionsRepo.update(t.id, { date: next })
                          announceTripMatch(next)
                        }}
                      />
                    </td>
                    <td className="px-3 py-3">{t.description}</td>
                    <td className="px-3 py-3">{t.type}</td>
                    <td className={`px-3 py-3 ${t.type === 'income' ? 'text-cyan' : 'text-ink'}`}>
                      {t.type === 'income' ? '+' : '−'}
                      {formatMoney(t.amount)}
                    </td>
                    <td className="px-3 py-3 text-mute">
                      {[cat?.name, sub ? `subscription: ${sub.name}` : null]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <DangerButton
                        onClick={() => void transactionsRepo.remove(t.id)}
                        label="Delete"
                        aria-label={`Delete ${t.description}`}
                      />
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      <Toast message={toast} testId="trip-toast" />
    </HudPanel>
  )
}

export { TransactionsPage as default }
