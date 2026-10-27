import type { Category, Subscription, Transaction } from '../../db/types'
import { formatMoney } from '../../lib/money'

interface CommandTransactionsTableProps {
  transactions: Transaction[]
  categories: Category[]
  subscriptions: Subscription[]
}

/** Read-only ledger for the Command tab. Editing stays on the Transactions tab. */
export function CommandTransactionsTable({
  transactions,
  categories,
  subscriptions,
}: CommandTransactionsTableProps) {
  return (
    <div className="overflow-x-auto border-2 border-cyan/30">
      <table className="w-full min-w-[36rem] text-left font-body text-lg">
        <thead className="bg-cyan/10 text-cyan">
          <tr>
            <th className="px-3 py-3 font-semibold" scope="col">
              Date
            </th>
            <th className="px-3 py-3 font-semibold" scope="col">
              Description
            </th>
            <th className="px-3 py-3 font-semibold" scope="col">
              Type
            </th>
            <th className="px-3 py-3 font-semibold" scope="col">
              Amount
            </th>
            <th className="px-3 py-3 font-semibold" scope="col">
              Category
            </th>
            <th className="px-3 py-3 font-semibold" scope="col">
              Subscription
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-3 py-6 text-center font-body text-lg text-mute">
                No transactions yet. Add one on the Transactions tab or import a spreadsheet from Settings.
              </td>
            </tr>
          ) : (
            transactions.map((t) => {
              const cat = categories.find((c) => c.id === t.categoryId)
              const sub = subscriptions.find((s) => s.id === t.subscriptionId)
              return (
                <tr key={t.id} className="border-t border-cyan/20 text-ink">
                  <td className="whitespace-nowrap px-3 py-3 text-mute">{t.date}</td>
                  <td className="px-3 py-3">{t.description}</td>
                  <td className="px-3 py-3 capitalize">{t.type}</td>
                  <td
                    className={`whitespace-nowrap px-3 py-3 tabular-nums ${
                      t.type === 'income' ? 'text-cyan' : 'text-ink'
                    }`}
                  >
                    {t.type === 'income' ? '+' : '−'}
                    {formatMoney(t.amount)}
                  </td>
                  <td className="px-3 py-3 text-mute">{cat?.name ?? '—'}</td>
                  <td className="px-3 py-3 text-mute">{sub?.name ?? '—'}</td>
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}
