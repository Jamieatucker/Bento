import { todayIsoDate } from './id'
import { parseMoney } from './money'

export type SpreadsheetKind = 'csv' | 'tsv' | 'xlsx'

export interface ParsedSheet {
  headers: string[]
  rows: Record<string, string | number | null>[]
  kind: SpreadsheetKind
}

const EXT_MAP: Record<string, SpreadsheetKind> = {
  csv: 'csv',
  tsv: 'tsv',
  xlsx: 'xlsx',
}

const MIME_MAP: Record<string, SpreadsheetKind> = {
  'text/csv': 'csv',
  'application/csv': 'csv',
  'text/tab-separated-values': 'tsv',
  'text/tsv': 'tsv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-excel': 'xlsx',
}

/** Detect kind from filename extension and/or MIME type (Safari/Android often omit extensions). */
export function detectSpreadsheetKind(
  filename: string,
  mimeType = '',
): SpreadsheetKind | null {
  const ext = filename.split('.').pop()?.toLowerCase() ?? ''
  if (filename.includes('.') && EXT_MAP[ext]) return EXT_MAP[ext]

  const mime = mimeType.toLowerCase().split(';')[0]?.trim() ?? ''
  if (mime && MIME_MAP[mime]) return MIME_MAP[mime]

  // Last resort: extension without requiring a dotted name already handled
  if (EXT_MAP[ext]) return EXT_MAP[ext]
  return null
}

function splitDelimited(text: string, delimiter: string): string[][] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim().length > 0)
  return lines.map((line) => {
    const cells: string[] = []
    let cur = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"'
          i++
        } else {
          inQuotes = !inQuotes
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(cur)
        cur = ''
      } else {
        cur += ch
      }
    }
    cells.push(cur)
    return cells.map((c) => c.trim())
  })
}

function matrixToSheet(matrix: string[][], kind: SpreadsheetKind): ParsedSheet {
  if (matrix.length === 0) {
    return { headers: [], rows: [], kind }
  }
  const rawHeaders = matrix[0].map((h, i) => (h.length ? h : `Column_${i + 1}`))
  const headers = dedupeHeaders(rawHeaders)
  const rows = matrix.slice(1).map((cells) => {
    const row: Record<string, string | number | null> = {}
    headers.forEach((header, i) => {
      const raw = cells[i] ?? ''
      const asMoney = parseMoney(raw)
      row[header] = asMoney !== null && /^-?[\d.,$]+$/.test(raw.replace(/\s/g, '')) ? asMoney : raw
    })
    return row
  })
  return { headers, rows, kind }
}

function dedupeHeaders(headers: string[]): string[] {
  const seen = new Map<string, number>()
  return headers.map((h) => {
    const count = seen.get(h) ?? 0
    seen.set(h, count + 1)
    return count === 0 ? h : `${h}_${count + 1}`
  })
}

export function coerceCell(value: unknown): string | number | null {
  if (value == null || value === '') return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'boolean') return value ? 1 : 0
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  const asMoney = parseMoney(String(value))
  if (asMoney !== null && typeof value === 'string' && /[\d.$]/.test(value)) {
    return asMoney
  }
  return String(value).trim()
}

export function parseDelimitedText(text: string, kind: 'csv' | 'tsv'): ParsedSheet {
  const delimiter = kind === 'tsv' ? '\t' : ','
  return matrixToSheet(splitDelimited(text, delimiter), kind)
}

/** Reject workbooks large enough to be a denial-of-service against the parser. */
export const MAX_SPREADSHEET_BYTES = 15 * 1024 * 1024

export function assertSpreadsheetSize(bytes: number): void {
  if (!Number.isFinite(bytes) || bytes > MAX_SPREADSHEET_BYTES) {
    throw new Error(
      `Spreadsheet is too large. The limit is ${MAX_SPREADSHEET_BYTES / (1024 * 1024)} MB.`,
    )
  }
}

/**
 * Parse an .xlsx buffer. Dynamically imports SheetJS so the main bundle stays lean.
 * The dependency is the patched 0.20.3 build (prototype pollution and ReDoS fixes);
 * only open files you trust anyway. Values only: styles, number formats, and VBA are skipped.
 */
export async function parseXlsxArrayBuffer(
  buffer: ArrayBuffer | Uint8Array,
): Promise<ParsedSheet> {
  assertSpreadsheetSize(buffer.byteLength)
  const XLSX = await import('xlsx')
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: true,
    cellStyles: false,
    cellNF: false,
    cellHTML: false,
    bookVBA: false,
  })
  const sheetName = workbook.SheetNames[0]
  if (!sheetName) {
    return { headers: [], rows: [], kind: 'xlsx' }
  }
  const sheet = workbook.Sheets[sheetName]
  const matrix = XLSX.utils.sheet_to_json<(string | number | boolean | Date | null)[]>(sheet, {
    header: 1,
    defval: null,
    raw: true,
  }) as unknown[][]

  if (matrix.length === 0) {
    return { headers: [], rows: [], kind: 'xlsx' }
  }

  const rawHeaders = (matrix[0] ?? []).map((h, i) => {
    if (h == null || h === '') return `Column_${i + 1}`
    return String(h).trim()
  })
  const headers = dedupeHeaders(rawHeaders)

  const rows = matrix.slice(1).map((cells) => {
    const row: Record<string, string | number | null> = {}
    headers.forEach((header, i) => {
      row[header] = coerceCell(cells[i])
    })
    return row
  })

  return { headers, rows, kind: 'xlsx' }
}

export async function parseSpreadsheetFile(file: File): Promise<ParsedSheet> {
  const kind = detectSpreadsheetKind(file.name, file.type)
  if (!kind) {
    throw new Error('Unsupported file type. Use .csv, .tsv, or .xlsx')
  }
  if (kind === 'xlsx') {
    assertSpreadsheetSize(file.size)
    const buffer = await file.arrayBuffer()
    return parseXlsxArrayBuffer(buffer)
  }
  assertSpreadsheetSize(file.size)
  const text = await file.text()
  return parseDelimitedText(text, kind)
}

/* -------------------------------------------------------------------------
 * Row mapping
 *
 * Headers are matched loosely (normalized, then substring) and, when a role
 * still has no column, inferred from cell content. Missing dates fall back to
 * the current date so a row is never dropped for a blank date — users can fix
 * dates inline in the Subscriptions / Budgets / Transactions tabs.
 * ---------------------------------------------------------------------- */

export interface TransactionDraft {
  date: string
  description: string
  amount: number
  type: 'expense' | 'income'
  categoryName: string | null
}

export type ImportTarget = 'transactions' | 'subscriptions' | 'budgets'

export interface SubscriptionDraft {
  name: string
  amount: number
  cadence: 'weekly' | 'biweekly' | 'monthly' | 'annually'
  nextDueDate: string
  notes: string
  active: boolean
  categoryName: string | null
}

export interface BudgetDraft {
  name: string
  limitAmount: number
  startDate: string
  endDate: string
  categoryName: string | null
}

/** Which spreadsheet column was chosen for each role. */
export type ColumnPlan = Record<string, string | null>

/**
 * User corrections to the auto-detected plan: a header name pins the role to
 * that column, `null` disables the role, and a missing key keeps auto-detect.
 */
export type ColumnOverrides = Record<string, string | null | undefined>

export interface MappingResult<T> {
  drafts: T[]
  skipped: number
  plan: ColumnPlan
}

export interface RoleSpec {
  key: string
  label: string
  required: boolean
}

/** Roles the Import UI exposes as override dropdowns, in display order. */
export const TARGET_ROLES: Record<ImportTarget, RoleSpec[]> = {
  transactions: [
    { key: 'amount', label: 'Amount', required: true },
    { key: 'date', label: 'Date', required: false },
    { key: 'description', label: 'Description', required: false },
    { key: 'type', label: 'Income / expense', required: false },
    { key: 'category', label: 'Category', required: false },
  ],
  subscriptions: [
    { key: 'name', label: 'Name', required: true },
    { key: 'amount', label: 'Amount', required: true },
    { key: 'cadence', label: 'Cadence', required: false },
    { key: 'nextDueDate', label: 'Next due', required: false },
    { key: 'notes', label: 'Notes', required: false },
    { key: 'category', label: 'Category', required: false },
  ],
  budgets: [
    { key: 'name', label: 'Name', required: true },
    { key: 'limitAmount', label: 'Limit', required: true },
    { key: 'startDate', label: 'Start date', required: false },
    { key: 'endDate', label: 'End date', required: false },
  ],
}

const DATE_KEYS = ['date', 'transaction date', 'trans date', 'posted', 'post date', 'when', 'day']
const DESC_KEYS = [
  'description',
  'memo',
  'payee',
  'merchant',
  'vendor',
  'item',
  'name',
  'title',
  'detail',
  'note',
]
const AMOUNT_KEYS = [
  'amount',
  'cost',
  'price',
  'charge',
  'debit',
  'spent',
  'paid',
  'value',
  'total',
  'sum',
]
const TYPE_KEYS = ['type', 'transaction type', 'credit debit', 'direction']

const SUB_NAME_KEYS = [
  'subscription',
  'service',
  'name',
  'merchant',
  'vendor',
  'product',
  'plan',
  'item',
  'title',
  'description',
]
const SUB_CADENCE_KEYS = [
  'cadence',
  'billing cycle',
  'frequency',
  'interval',
  'billing',
  'cycle',
  'recurrence',
  'period',
]
const SUB_DUE_KEYS = [
  'next due',
  'next due date',
  'next payment',
  'next billing',
  'renewal date',
  'renews',
  'due date',
  'due',
  'date',
]
const SUB_NOTES_KEYS = ['notes', 'note', 'comment', 'remarks', 'memo', 'description']

const BUDGET_NAME_KEYS = ['budget', 'envelope', 'category', 'bucket', 'name', 'title', 'item']
const BUDGET_LIMIT_KEYS = [
  'limit',
  'budget amount',
  'cap',
  'planned',
  'target',
  'allocated',
  'allowance',
  'amount',
  'total',
  'value',
]
const BUDGET_START_KEYS = ['start date', 'start', 'anchor', 'begins', 'from', 'check in', 'depart']
const BUDGET_END_KEYS = ['end date', 'end', 'until', 'through', 'check out', 'return', 'arrives']

const CATEGORY_KEYS = ['category', 'categories', 'group', 'tag', 'class', 'bucket']

function normalizeHeader(header: string): string {
  return header.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/**
 * Resolve a role to a header: exact normalized match first (so "Amount" beats
 * "Total Amount"), then substring so "Amount (USD)" / "Monthly Limit" match.
 */
function matchHeader(
  headers: string[],
  candidates: string[],
  taken: Set<string> = new Set(),
): string | null {
  const pool = headers
    .filter((h) => !taken.has(h))
    .map((h) => ({ raw: h, norm: normalizeHeader(h) }))

  for (const candidate of candidates) {
    const norm = normalizeHeader(candidate)
    const exact = pool.find((h) => h.norm === norm)
    if (exact) return exact.raw
  }
  for (const candidate of candidates) {
    const norm = normalizeHeader(candidate)
    if (norm.length < 3) continue
    const partial = pool.find((h) => h.norm.includes(norm))
    if (partial) return partial.raw
  }
  return null
}

function looksLikeDate(value: string | number | null): boolean {
  if (value == null || typeof value === 'number') return false
  const s = String(value).trim()
  if (!s) return false
  if (/^\d{4}-\d{1,2}-\d{1,2}/.test(s)) return true
  if (/^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}$/.test(s)) return true
  if (/[a-z]{3}/i.test(s) && Number.isFinite(Date.parse(s))) return true
  return false
}

function looksNumeric(value: string | number | null): boolean {
  if (typeof value === 'number') return Number.isFinite(value)
  if (value == null) return false
  if (looksLikeDate(value)) return false
  return parseMoney(value) !== null
}

interface ColumnProfile {
  header: string
  filled: number
  numeric: number
  dateLike: number
  text: number
}

function profileColumns(
  headers: string[],
  rows: Record<string, string | number | null>[],
): ColumnProfile[] {
  return headers.map((header) => {
    const profile: ColumnProfile = { header, filled: 0, numeric: 0, dateLike: 0, text: 0 }
    for (const row of rows) {
      const value = row[header]
      if (value == null || value === '') continue
      profile.filled += 1
      if (looksLikeDate(value)) profile.dateLike += 1
      else if (looksNumeric(value)) profile.numeric += 1
      else profile.text += 1
    }
    return profile
  })
}

function pickByContent(
  profiles: ColumnProfile[],
  kind: 'numeric' | 'dateLike' | 'text',
  taken: Set<string>,
): string | null {
  const hit = profiles.find(
    (p) => !taken.has(p.header) && p.filled > 0 && p[kind] / p.filled >= 0.6,
  )
  return hit ? hit.header : null
}

function cellString(row: Record<string, string | number | null>, key: string | null): string {
  if (!key) return ''
  const v = row[key]
  if (v == null) return ''
  return String(v).trim()
}

function cellAmount(
  row: Record<string, string | number | null>,
  key: string | null,
): number | null {
  if (!key) return null
  const raw = row[key]
  return typeof raw === 'number' ? (Number.isFinite(raw) ? raw : null) : parseMoney(raw)
}

function pad2(value: string | number): string {
  return String(value).padStart(2, '0')
}

function toLocalIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

/**
 * Coerce a cell into `YYYY-MM-DD`. Blank or unparseable values fall back to
 * `fallback` (today) rather than dropping the row.
 */
export function normalizeIsoDate(raw: unknown, fallback: string): string {
  if (raw == null || raw === '') return fallback
  if (raw instanceof Date) return toLocalIsoDate(raw)

  const s = String(raw).trim()
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (iso) return `${iso[1]}-${pad2(iso[2])}-${pad2(iso[3])}`

  const slashed = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/)
  if (slashed) {
    const [, month, day, rawYear] = slashed
    const year = rawYear.length === 2 ? `20${rawYear}` : rawYear
    return `${year}-${pad2(month)}-${pad2(day)}`
  }

  const parsed = Date.parse(s)
  if (!Number.isFinite(parsed)) return fallback
  return toLocalIsoDate(new Date(parsed))
}

function isBiweeklyText(t: string): boolean {
  return (
    t.includes('biweek') ||
    t.includes('bi week') ||
    t.includes('fortnight') ||
    t.includes('every other week') ||
    /2\s*week/.test(t)
  )
}

function parseCadence(raw: string): SubscriptionDraft['cadence'] {
  const t = raw.toLowerCase().replace(/[_-]/g, ' ').trim()
  if (!t) return 'monthly'
  if (isBiweeklyText(t)) return 'biweekly'
  if (t.includes('week')) return 'weekly'
  if (t.includes('year') || t.includes('annual') || t.includes('yr')) return 'annually'
  return 'monthly'
}

/**
 * Two-phase plan builder. Every role gets a shot at a header match before any
 * role falls back to content inference, so a labelled column (e.g. Category)
 * is never swallowed by an inferred one (e.g. Description).
 */
function buildPlan(
  headers: string[],
  rows: Record<string, string | number | null>[],
  headerPhase: { role: string; keys: string[] }[],
  inferPhase: { role: string; kind: 'numeric' | 'dateLike' | 'text' }[],
): ColumnPlan {
  const plan: ColumnPlan = {}
  const taken = new Set<string>()

  for (const { role, keys } of headerPhase) {
    const hit = matchHeader(headers, keys, taken)
    plan[role] = hit
    if (hit) taken.add(hit)
  }

  const profiles = profileColumns(headers, rows)
  for (const { role, kind } of inferPhase) {
    if (plan[role]) continue
    const hit = pickByContent(profiles, kind, taken)
    plan[role] = hit
    if (hit) taken.add(hit)
  }

  return plan
}

function planTransactionColumns(
  headers: string[],
  rows: Record<string, string | number | null>[],
): ColumnPlan {
  return buildPlan(
    headers,
    rows,
    [
      { role: 'amount', keys: AMOUNT_KEYS },
      { role: 'date', keys: DATE_KEYS },
      { role: 'category', keys: CATEGORY_KEYS },
      { role: 'type', keys: TYPE_KEYS },
      { role: 'description', keys: DESC_KEYS },
    ],
    [
      { role: 'amount', kind: 'numeric' },
      { role: 'date', kind: 'dateLike' },
      { role: 'description', kind: 'text' },
    ],
  )
}

function planSubscriptionColumns(
  headers: string[],
  rows: Record<string, string | number | null>[],
): ColumnPlan {
  return buildPlan(
    headers,
    rows,
    [
      { role: 'amount', keys: AMOUNT_KEYS },
      { role: 'category', keys: CATEGORY_KEYS },
      { role: 'cadence', keys: SUB_CADENCE_KEYS },
      { role: 'nextDueDate', keys: SUB_DUE_KEYS },
      { role: 'name', keys: SUB_NAME_KEYS },
      { role: 'notes', keys: SUB_NOTES_KEYS },
    ],
    [
      { role: 'amount', kind: 'numeric' },
      { role: 'name', kind: 'text' },
      { role: 'nextDueDate', kind: 'dateLike' },
    ],
  )
}

function planBudgetColumns(
  headers: string[],
  rows: Record<string, string | number | null>[],
): ColumnPlan {
  return buildPlan(
    headers,
    rows,
    [
      { role: 'limitAmount', keys: BUDGET_LIMIT_KEYS },
      { role: 'startDate', keys: BUDGET_START_KEYS },
      { role: 'endDate', keys: BUDGET_END_KEYS },
      { role: 'name', keys: BUDGET_NAME_KEYS },
    ],
    [
      { role: 'limitAmount', kind: 'numeric' },
      { role: 'name', kind: 'text' },
      { role: 'startDate', kind: 'dateLike' },
      { role: 'endDate', kind: 'dateLike' },
    ],
  )
}

const PLANNERS: Record<
  ImportTarget,
  (headers: string[], rows: Record<string, string | number | null>[]) => ColumnPlan
> = {
  transactions: planTransactionColumns,
  subscriptions: planSubscriptionColumns,
  budgets: planBudgetColumns,
}

/**
 * Auto-detected plan for a target, with user overrides applied last. Overrides
 * may reuse a column across roles (e.g. Category as both budget name and
 * category) — the uniqueness rule only guides auto-detection.
 */
export function planColumns(
  sheet: ParsedSheet,
  target: ImportTarget,
  overrides: ColumnOverrides = {},
): ColumnPlan {
  const plan = PLANNERS[target](sheet.headers, sheet.rows)
  for (const role of TARGET_ROLES[target].map((r) => r.key)) {
    const override = overrides[role]
    if (override === undefined) continue
    plan[role] = override && sheet.headers.includes(override) ? override : null
  }
  return plan
}

function draftFromTransactionPlan(
  row: Record<string, string | number | null>,
  plan: ColumnPlan,
  today: string,
): TransactionDraft | null {
  const amount = cellAmount(row, plan.amount)
  if (amount == null) return null

  let type: 'expense' | 'income' = 'expense'
  const typeText = cellString(row, plan.type).toLowerCase()
  if (typeText.includes('income') || typeText.includes('credit') || typeText.includes('deposit')) {
    type = 'income'
  }

  return {
    date: normalizeIsoDate(plan.date ? row[plan.date] : null, today),
    description: cellString(row, plan.description) || 'Imported',
    amount: Math.abs(amount),
    type,
    categoryName: cellString(row, plan.category) || null,
  }
}

function draftFromSubscriptionPlan(
  row: Record<string, string | number | null>,
  plan: ColumnPlan,
  today: string,
): SubscriptionDraft | null {
  const amount = cellAmount(row, plan.amount)
  const name = cellString(row, plan.name)
  if (!name || amount == null) return null

  const notes = plan.notes && plan.notes !== plan.name ? cellString(row, plan.notes) : ''

  return {
    name,
    amount: Math.abs(amount),
    cadence: parseCadence(cellString(row, plan.cadence)),
    nextDueDate: normalizeIsoDate(plan.nextDueDate ? row[plan.nextDueDate] : null, today),
    notes,
    active: true,
    categoryName: cellString(row, plan.category) || null,
  }
}

function draftFromBudgetPlan(
  row: Record<string, string | number | null>,
  plan: ColumnPlan,
  today: string,
): BudgetDraft | null {
  const limitAmount = cellAmount(row, plan.limitAmount)
  const name = cellString(row, plan.name)
  if (!name || limitAmount == null || limitAmount === 0) return null

  const startDate = normalizeIsoDate(plan.startDate ? row[plan.startDate] : null, today)
  const endRaw = plan.endDate ? normalizeIsoDate(row[plan.endDate], startDate) : startDate
  const endDate = endRaw >= startDate ? endRaw : startDate
  return {
    name,
    limitAmount: Math.abs(limitAmount),
    startDate,
    endDate,
    categoryName: null,
  }
}

function mapRows<T>(
  sheet: ParsedSheet,
  plan: ColumnPlan,
  today: string,
  map: (row: Record<string, string | number | null>, plan: ColumnPlan, today: string) => T | null,
): MappingResult<T> {
  const drafts: T[] = []
  let skipped = 0
  for (const row of sheet.rows) {
    const draft = map(row, plan, today)
    if (draft) drafts.push(draft)
    else skipped += 1
  }
  return { drafts, skipped, plan }
}

export function mapSheetToTransactions(
  sheet: ParsedSheet,
  today: string,
  overrides: ColumnOverrides = {},
): MappingResult<TransactionDraft> {
  return mapRows(sheet, planColumns(sheet, 'transactions', overrides), today, draftFromTransactionPlan)
}

export function mapSheetToSubscriptions(
  sheet: ParsedSheet,
  today: string,
  overrides: ColumnOverrides = {},
): MappingResult<SubscriptionDraft> {
  return mapRows(
    sheet,
    planColumns(sheet, 'subscriptions', overrides),
    today,
    draftFromSubscriptionPlan,
  )
}

export function mapSheetToBudgets(
  sheet: ParsedSheet,
  today: string,
  overrides: ColumnOverrides = {},
): MappingResult<BudgetDraft> {
  return mapRows(sheet, planColumns(sheet, 'budgets', overrides), today, draftFromBudgetPlan)
}

/** Discriminated union so callers can map once and commit with full typing. */
export type TargetMapping =
  | ({ target: 'transactions' } & MappingResult<TransactionDraft>)
  | ({ target: 'subscriptions' } & MappingResult<SubscriptionDraft>)
  | ({ target: 'budgets' } & MappingResult<BudgetDraft>)

export function mapSheetForTarget(
  sheet: ParsedSheet,
  target: ImportTarget,
  today: string,
  overrides: ColumnOverrides = {},
): TargetMapping {
  if (target === 'transactions') {
    return { target, ...mapSheetToTransactions(sheet, today, overrides) }
  }
  if (target === 'subscriptions') {
    return { target, ...mapSheetToSubscriptions(sheet, today, overrides) }
  }
  return { target, ...mapSheetToBudgets(sheet, today, overrides) }
}

function singleRowSheet(row: Record<string, string | number | null>): ParsedSheet {
  return { headers: Object.keys(row), rows: [row], kind: 'csv' }
}

/** Single-row convenience wrappers (same rules as the sheet-level mappers). */
export function rowToTransactionDraft(
  row: Record<string, string | number | null>,
  today: string = todayIsoDate(),
): TransactionDraft | null {
  return mapSheetToTransactions(singleRowSheet(row), today).drafts[0] ?? null
}

export function rowToSubscriptionDraft(
  row: Record<string, string | number | null>,
  today: string = todayIsoDate(),
): SubscriptionDraft | null {
  return mapSheetToSubscriptions(singleRowSheet(row), today).drafts[0] ?? null
}

export function rowToBudgetDraft(
  row: Record<string, string | number | null>,
  today: string = todayIsoDate(),
): BudgetDraft | null {
  return mapSheetToBudgets(singleRowSheet(row), today).drafts[0] ?? null
}

export function importColumnHint(target: ImportTarget): string {
  switch (target) {
    case 'transactions':
      return 'Best with Date, Description/Memo, Amount. Only an amount column is required — missing dates default to today.'
    case 'subscriptions':
      return 'Best with Name/Service, Amount, Cadence, Next Due. Name + amount are required; cadence defaults to monthly and the due date to today.'
    case 'budgets':
      return 'Best with Name, Limit, Start Date, End Date. Name + limit are required; missing dates default to today and the end date defaults to the start date.'
  }
}

/** Human-readable summary of which column filled each role. */
export function describePlan(plan: ColumnPlan): string {
  const parts = Object.entries(plan)
    .filter(([, header]) => header)
    .map(([role, header]) => `${role}: ${header}`)
  return parts.length ? parts.join(' · ') : 'no columns matched'
}
