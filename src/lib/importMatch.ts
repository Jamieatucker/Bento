/** Identity keys so a re-import updates a row instead of creating a duplicate. */

export function normalizeMatchName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function subscriptionMatchKey(name: string): string {
  return normalizeMatchName(name)
}

export function budgetMatchKey(name: string): string {
  return normalizeMatchName(name)
}

export function transactionMatchKey(date: string, description: string): string {
  return `${date}|${normalizeMatchName(description)}`
}

export interface BulkWriteResult {
  written: number
  created: number
  updated: number
}

export function emptyWriteResult(): BulkWriteResult {
  return { written: 0, created: 0, updated: 0 }
}

export function describeWriteResult(result: BulkWriteResult): string {
  if (result.updated === 0) return ''
  if (result.created === 0) return ` ${result.updated} existing row(s) updated.`
  return ` ${result.created} new, ${result.updated} updated.`
}
