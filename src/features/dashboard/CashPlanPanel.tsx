import { useEffect, useMemo, useState } from 'react'
import { Field, SelectInput, TextInput } from '../../components/FormControls'
import { HudPanel } from '../../components/HudPanel'
import type { Budget } from '../../db/types'
import {
  HORIZON_UNITS,
  allowanceBreakdown,
  loadCashPlanPref,
  overcommitMessage,
  planCash,
  saveCashPlanPref,
  type HorizonUnit,
} from '../../lib/cashPlan'
import { formatMoney } from '../../lib/money'

interface CashPlanPanelProps {
  budgets: Budget[]
  monthlySubscriptionBurn: number
}

export function CashPlanPanel({ budgets, monthlySubscriptionBurn }: CashPlanPanelProps) {
  const [cashOnHand, setCashOnHand] = useState(() => loadCashPlanPref().cashOnHand)
  const [horizonCount, setHorizonCount] = useState(() => loadCashPlanPref().horizonCount)
  const [horizonUnit, setHorizonUnit] = useState<HorizonUnit>(
    () => loadCashPlanPref().horizonUnit,
  )

  useEffect(() => {
    saveCashPlanPref({ cashOnHand, horizonCount, horizonUnit })
  }, [cashOnHand, horizonCount, horizonUnit])

  const plan = useMemo(
    () =>
      planCash({
        cashOnHand: Number(cashOnHand),
        horizonCount: Number(horizonCount),
        horizonUnit,
        timelines: budgets.map((b) => ({
          limitAmount: b.limitAmount,
          startDate: b.startDate,
          endDate: b.endDate,
        })),
        monthlySubscriptionBurn,
      }),
    [cashOnHand, horizonCount, horizonUnit, budgets, monthlySubscriptionBurn],
  )

  const unitLabel = horizonCount === '1' ? horizonUnit.slice(0, -1) : horizonUnit
  const allowance = plan ? allowanceBreakdown(plan, horizonUnit) : null
  const warning = plan ? overcommitMessage(plan, `${horizonCount} ${unitLabel}`) : null

  return (
    <HudPanel
      id="your-money"
      title="Your Money"
      subtitle="Enter the cash you have now and a time period. The plan subtracts trip timelines that overlap that window, plus subscriptions."
    >
      <form
        className="grid gap-4 sm:grid-cols-3"
        onSubmit={(e) => e.preventDefault()}
        aria-describedby="cash-plan-summary"
      >
        <Field
          label="Current money total"
          hint="Cash and accounts you can spend from."
        >
          <TextInput
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={cashOnHand}
            onChange={(e) => setCashOnHand(e.target.value)}
            placeholder="0.00"
            aria-label="Current money total in dollars"
          />
        </Field>
        <Field label="Time period">
          <TextInput
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={horizonCount}
            onChange={(e) => setHorizonCount(e.target.value)}
            aria-label="Number of weeks, months, or years"
          />
        </Field>
        <Field label="Period unit">
          <SelectInput
            value={horizonUnit}
            onChange={(e) => setHorizonUnit(e.target.value as HorizonUnit)}
            aria-label="Weeks, months, or years"
          >
            {HORIZON_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </SelectInput>
        </Field>
      </form>

      {plan && allowance ? (
        <div
          id="cash-plan-summary"
          className="mt-5 grid gap-3 sm:grid-cols-2"
          role="status"
          aria-live="polite"
        >
          <p
            data-testid="allowance-breakdown"
            className="border-2 border-grey/50 bg-void px-4 py-3 font-body text-lg text-ink"
          >
            <span className="block text-base font-semibold text-cyan">Allowance Breakdown</span>
            {formatMoney(allowance.primary.amount)} each {allowance.primary.unit}
            <span className="block text-base text-mute">
              {allowance.secondary
                .map((line) => `${formatMoney(line.amount)} per ${line.unit}`)
                .join(' · ')}
            </span>
          </p>
          <p className="border-2 border-grey/50 bg-void px-4 py-3 font-body text-lg text-ink">
            <span className="block text-base font-semibold text-cyan">Already planned</span>
            Trip timelines {formatMoney(plan.envelopeCommit)} · subscriptions{' '}
            {formatMoney(plan.subscriptionCommit)}
          </p>
          <div
            data-testid="spendable-summary"
            className={`border-2 bg-void px-4 py-3 font-body text-lg text-ink sm:col-span-2 ${
              warning ? 'border-danger' : 'border-cyan/40'
            }`}
          >
            <p className="text-base font-semibold text-cyan">
              Spendable over {horizonCount} {unitLabel}
            </p>
            <p>{formatMoney(plan.remaining)} after trip timelines and subscriptions</p>
            {warning ? <p className="mt-1 text-danger">{warning}</p> : null}
          </div>
        </div>
      ) : (
        <p id="cash-plan-summary" className="mt-4 font-body text-lg text-mute">
          Enter a current total and a period of at least one week, month, or year to see the plan.
        </p>
      )}
    </HudPanel>
  )
}
