import type { Budget, PlannedItem } from '../db/types'

export function normalizePlannedItems(value: unknown): PlannedItem[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is PlannedItem => {
      if (!item || typeof item !== 'object') return false
      const row = item as PlannedItem
      return typeof row.id === 'string' && typeof row.label === 'string' && Number.isFinite(row.amount)
    })
    .map((item) => ({
      id: item.id,
      label: item.label,
      amount: item.amount,
      ...(item.logged === true ? { logged: true } : {}),
    }))
}

/** Fill fields added in v2 so old Dexie rows and JSON backups still work. */
export function normalizeBudget(raw: Budget): Budget {
  const start = raw.startDate || ''
  const end = raw.endDate && raw.endDate >= start ? raw.endDate : start
  return {
    ...raw,
    startDate: start,
    endDate: end,
    cashOnHand: Number.isFinite(raw.cashOnHand) ? raw.cashOnHand : 0,
    plannedItems: normalizePlannedItems(raw.plannedItems),
    period: raw.period ?? null,
    categoryId: raw.categoryId ?? null,
  }
}
