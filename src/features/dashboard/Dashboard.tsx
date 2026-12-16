import { useMemo } from 'react'
import { BarChart } from '../../components/charts/BarChart'
import { PieChart } from '../../components/charts/PieChart'
import { BentoCell } from '../../components/molecules/BentoCell'
import { BentoGrid, BentoSpan } from '../../components/organisms/BentoGrid'
import type { FeatureId } from '../../components/NavTabs'
import {
  useBudgets,
  useCategories,
  useSubscriptions,
  useTransactions,
} from '../../hooks/useFinanceLive'
import { budgetBars } from '../../lib/budgetSpend'
import { formatMoney } from '../../lib/money'
import { monthlySubscriptionBurn, subscriptionChartSlices } from '../../lib/subscriptionBurn'
import { CashPlanPanel } from './CashPlanPanel'
import { CommandTransactionsTable } from './CommandTransactionsTable'

interface DashboardProps {
  onNavigate: (id: FeatureId) => void
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const subscriptions = useSubscriptions()
  const budgets = useBudgets()
  const transactions = useTransactions('desc')
  const categories = useCategories()

  const slices = useMemo(() => subscriptionChartSlices(subscriptions), [subscriptions])
  const bars = useMemo(() => budgetBars(budgets, transactions), [budgets, transactions])
  const burn = useMemo(() => monthlySubscriptionBurn(subscriptions), [subscriptions])
  const net = useMemo(() => {
    return transactions.reduce((sum, t) => sum + (t.type === 'income' ? t.amount : -t.amount), 0)
  }, [transactions])

  return (
    <BentoGrid>
      <BentoSpan>
        <BentoCell
          title="Digest"
          subtitle="Subscriptions, trip budgets, and the ledger, packed like a bento tray. Data never leaves this device."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onNavigate('subscriptions')}
              className="bento-lift min-h-11 rounded-xl border-2 border-wood/40 bg-void px-4 py-4 text-left transition hover:border-shu"
            >
              <p className="font-body text-base font-semibold text-mute">Monthly subscriptions</p>
              <p className="mt-1 font-display text-2xl text-shu">{formatMoney(burn)}</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="bento-lift min-h-11 rounded-xl border-2 border-wood/40 bg-void px-4 py-4 text-left transition hover:border-shu"
            >
              <p className="font-body text-base font-semibold text-mute">Trip budgets</p>
              <p className="mt-1 font-display text-2xl text-shu">{String(budgets.length)}</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="bento-lift min-h-11 rounded-xl border-2 border-wood/40 bg-void px-4 py-4 text-left transition hover:border-shu"
            >
              <p className="font-body text-base font-semibold text-mute">Net (all time)</p>
              <p className="mt-1 font-display text-2xl text-shu">{formatMoney(net)}</p>
            </button>
          </div>
        </BentoCell>
      </BentoSpan>

      <BentoSpan>
        <CashPlanPanel budgets={budgets} monthlySubscriptionBurn={burn} />
      </BentoSpan>

      <BentoSpan span="half">
        <BentoCell
          title="Active subscriptions"
          subtitle="Each slice is the monthly equivalent of that charge. Hover a slice on a computer, or swipe the names on a phone."
          actions={
            <button type="button" className="ft-btn border-2 border-grey text-ink" onClick={() => onNavigate('subscriptions')}>
              Open tab
            </button>
          }
        >
          <PieChart
            slices={slices}
            title="Active subscription spend"
            emptyMessage="No active subscriptions with a price yet. Add one on the Subscriptions tab."
            persistKey="digest-subscriptions"
          />
        </BentoCell>
      </BentoSpan>

      <BentoSpan span="half">
        <BentoCell
          title="Trip budgets"
          subtitle="Spent versus limit on each trip timeline. The fill turns brighter red when spend is over the limit."
          actions={
            <button type="button" className="ft-btn border-2 border-grey text-ink" onClick={() => onNavigate('budgets')}>
              Open tab
            </button>
          }
        >
          <BarChart bars={bars} />
        </BentoCell>
      </BentoSpan>

      <BentoSpan>
        <BentoCell
          title="Transactions"
          subtitle="Newest first. Edit or delete rows on the Transactions tab."
          actions={
            <button
              type="button"
              className="ft-btn border-2 border-grey text-ink"
              onClick={() => onNavigate('transactions')}
            >
              Open tab
            </button>
          }
        >
          <CommandTransactionsTable
            transactions={transactions}
            categories={categories}
            subscriptions={subscriptions}
          />
        </BentoCell>
      </BentoSpan>
    </BentoGrid>
  )
}
