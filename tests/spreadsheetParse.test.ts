import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import {
  assertSpreadsheetSize,
  detectSpreadsheetKind,
  MAX_SPREADSHEET_BYTES,
  mapSheetForTarget,
  mapSheetToBudgets,
  mapSheetToSubscriptions,
  mapSheetToTransactions,
  normalizeIsoDate,
  parseDelimitedText,
  parseSpreadsheetFile,
  parseXlsxArrayBuffer,
  planColumns,
  rowToBudgetDraft,
  rowToSubscriptionDraft,
  rowToTransactionDraft,
  TARGET_ROLES,
} from '../src/lib/spreadsheetParse'
import * as XLSX from 'xlsx'

const TODAY = '2026-09-08'

describe('spreadsheet detect + parse', () => {
  it('uses SheetJS 0.20.2 or newer, past the 0.18.5 advisories', () => {
    const pkg = JSON.parse(readFileSync(new URL('../node_modules/xlsx/package.json', import.meta.url), 'utf8')) as {
      version: string
    }
    const [major, minor, patch] = pkg.version.split('.').map(Number)
    expect(major).toBe(0)
    expect(minor > 20 || (minor === 20 && patch >= 2)).toBe(true)
  })

  it('rejects a spreadsheet over 15 MB before parsing it', () => {
    expect(() => assertSpreadsheetSize(MAX_SPREADSHEET_BYTES)).not.toThrow()
    expect(() => assertSpreadsheetSize(MAX_SPREADSHEET_BYTES + 1)).toThrow(/15 MB/)
  })

  it('detects allowed extensions and MIME types', () => {
    expect(detectSpreadsheetKind('ledger.csv')).toBe('csv')
    expect(detectSpreadsheetKind('ledger.TSV')).toBe('tsv')
    expect(detectSpreadsheetKind('ledger.xlsx')).toBe('xlsx')
    expect(detectSpreadsheetKind('ledger.xls')).toBeNull()
    expect(detectSpreadsheetKind('download', 'text/csv')).toBe('csv')
    expect(detectSpreadsheetKind('download', 'text/tab-separated-values')).toBe('tsv')
    expect(
      detectSpreadsheetKind(
        'download',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ),
    ).toBe('xlsx')
  })

  it('parses CSV headers and money cells', () => {
    const sheet = parseDelimitedText(
      'Date,Description,Amount\n2026-01-02,Coffee,$4.50\n2026-01-03,"Gym, monthly",45',
      'csv',
    )
    expect(sheet.headers).toEqual(['Date', 'Description', 'Amount'])
    expect(sheet.rows).toHaveLength(2)
    expect(sheet.rows[0].Amount).toBe(4.5)
    expect(sheet.rows[1].Description).toBe('Gym, monthly')
  })

  it('parses TSV', () => {
    const sheet = parseDelimitedText('Date\tAmount\n2026-02-01\t12.3', 'tsv')
    expect(sheet.kind).toBe('tsv')
    expect(sheet.rows[0].Amount).toBe(12.3)
  })

  it('parses xlsx buffers with numeric cells and headers (lazy SheetJS)', async () => {
    const aoa = [
      ['Date', 'Memo', 'Amount'],
      ['2026-03-01', 'Paycheck', 2000],
      ['2026-03-02', 'Rent', 1200.5],
    ]
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
    const buffer = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as Uint8Array
    const sheet = await parseXlsxArrayBuffer(buffer)
    expect(sheet.kind).toBe('xlsx')
    expect(sheet.headers).toEqual(['Date', 'Memo', 'Amount'])
    expect(sheet.rows[1].Amount).toBe(1200.5)
  })

  it('parseSpreadsheetFile routes csv / tsv / xlsx by extension', async () => {
    const csv = new File(['Date,Description,Amount\n2026-05-01,Tea,3.25\n'], 'tea.csv', {
      type: 'text/csv',
    })
    const csvSheet = await parseSpreadsheetFile(csv)
    expect(csvSheet.kind).toBe('csv')
    expect(csvSheet.rows[0].Amount).toBe(3.25)

    const tsv = new File(['Date\tDescription\tAmount\n2026-05-02\tBus\t2.5\n'], 'bus.tsv', {
      type: 'text/tab-separated-values',
    })
    const tsvSheet = await parseSpreadsheetFile(tsv)
    expect(tsvSheet.kind).toBe('tsv')
    expect(tsvSheet.rows[0].Description).toBe('Bus')

    const ws = XLSX.utils.aoa_to_sheet([
      ['Date', 'Description', 'Amount'],
      ['2026-05-03', 'Snack', 1.75],
    ])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
    const bytes = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as Uint8Array
    const xlsx = new File([bytes], 'snack.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const xlsxSheet = await parseSpreadsheetFile(xlsx)
    expect(xlsxSheet.kind).toBe('xlsx')
    expect(xlsxSheet.rows[0].Amount).toBe(1.75)
  })
})

describe('date coercion', () => {
  it('accepts ISO, slashed, and textual dates; falls back when blank or junk', () => {
    expect(normalizeIsoDate('2026-1-5', TODAY)).toBe('2026-01-05')
    expect(normalizeIsoDate('09/01/2026', TODAY)).toBe('2026-09-01')
    expect(normalizeIsoDate('3/4/26', TODAY)).toBe('2026-03-04')
    expect(normalizeIsoDate('Jan 5, 2026', TODAY)).toBe('2026-01-05')
    expect(normalizeIsoDate('', TODAY)).toBe(TODAY)
    expect(normalizeIsoDate(null, TODAY)).toBe(TODAY)
    expect(normalizeIsoDate('n/a', TODAY)).toBe(TODAY)
  })
})

describe('transaction mapping', () => {
  it('maps loose headers like "Amount (USD)" and defaults a missing date to today', () => {
    const sheet = parseDelimitedText(
      'Transaction Date,Merchant,Amount (USD)\n09/01/2026,Kroger,54.20',
      'csv',
    )
    const { drafts, skipped } = mapSheetToTransactions(sheet, TODAY)
    expect(skipped).toBe(0)
    expect(drafts[0]).toEqual({
      date: '2026-09-01',
      description: 'Kroger',
      amount: 54.2,
      type: 'expense',
      categoryName: null,
    })

    const noDate = parseDelimitedText('Item,Cost\nCoffee,4.50', 'csv')
    expect(mapSheetToTransactions(noDate, TODAY).drafts[0]).toEqual({
      date: TODAY,
      description: 'Coffee',
      amount: 4.5,
      type: 'expense',
      categoryName: null,
    })
  })

  it('infers columns when headers are meaningless, and flags income', () => {
    const sheet = parseDelimitedText('Col1,Col2,Col3\n2026-09-02,Gas station,44.10', 'csv')
    const { drafts, plan } = mapSheetToTransactions(sheet, TODAY)
    expect(plan.amount).toBe('Col3')
    expect(plan.date).toBe('Col1')
    expect(drafts[0].description).toBe('Gas station')

    const income = parseDelimitedText('Date,Memo,Amount,Type\n2026-09-02,Payroll,2000,credit', 'csv')
    expect(mapSheetToTransactions(income, TODAY).drafts[0].type).toBe('income')
  })

  it('skips rows with no usable amount', () => {
    const sheet = parseDelimitedText('Date,Description,Amount\n2026-09-02,Ghost,n/a', 'csv')
    const { drafts, skipped } = mapSheetToTransactions(sheet, TODAY)
    expect(drafts).toHaveLength(0)
    expect(skipped).toBe(1)
    expect(rowToTransactionDraft({ Description: 'No amount' }, TODAY)).toBeNull()
  })
})

describe('subscription mapping', () => {
  it('maps service sheets and defaults cadence/due date', () => {
    const sheet = parseDelimitedText(
      'Service,Price,Billing Cycle,Next Payment\nNetflix,15.99,Monthly,2026-10-01',
      'csv',
    )
    expect(mapSheetToSubscriptions(sheet, TODAY).drafts[0]).toEqual({
      name: 'Netflix',
      amount: 15.99,
      cadence: 'monthly',
      nextDueDate: '2026-10-01',
      notes: '',
      active: true,
      categoryName: null,
    })

    const sparse = parseDelimitedText('Subscription,Monthly Cost\nHulu,17.99', 'csv')
    expect(mapSheetToSubscriptions(sparse, TODAY).drafts[0]).toMatchObject({
      name: 'Hulu',
      amount: 17.99,
      cadence: 'monthly',
      nextDueDate: TODAY,
    })
  })

  it('reads cadence synonyms and requires a name plus amount', () => {
    const sheet = parseDelimitedText(
      'Name,Amount,Frequency\nGym,30,every 2 weeks\nDomain,12,yearly',
      'csv',
    )
    const { drafts } = mapSheetToSubscriptions(sheet, TODAY)
    expect(drafts.map((d) => d.cadence)).toEqual(['biweekly', 'annually'])
    expect(rowToSubscriptionDraft({ Amount: 10 }, TODAY)).toBeNull()
  })
})

describe('budget mapping', () => {
  it('maps name/limit sheets and defaults start and end dates', () => {
    const sheet = parseDelimitedText('Category,Limit\nGroceries,400', 'csv')
    expect(mapSheetToBudgets(sheet, TODAY).drafts[0]).toEqual({
      name: 'Groceries',
      limitAmount: 400,
      startDate: TODAY,
      endDate: TODAY,
      categoryName: null,
    })

    const full = parseDelimitedText(
      'Envelope,Planned,Start Date,End Date\nBeach,1800,09/01/2026,09/08/2026',
      'csv',
    )
    expect(mapSheetToBudgets(full, TODAY).drafts[0]).toEqual({
      name: 'Beach',
      limitAmount: 1800,
      startDate: '2026-09-01',
      endDate: '2026-09-08',
      categoryName: null,
    })
  })

  it('requires both a name and a limit', () => {
    expect(rowToBudgetDraft({ Name: 'Only name' }, TODAY)).toBeNull()
    expect(rowToBudgetDraft({ Limit: 100 }, TODAY)).toBeNull()
  })
})

describe('category column', () => {
  it('captures a Category column without stealing it from Description', () => {
    const sheet = parseDelimitedText(
      'Date,Category,Amount\n2026-09-02,Groceries,54.20',
      'csv',
    )
    const { drafts, plan } = mapSheetToTransactions(sheet, TODAY)
    expect(plan.category).toBe('Category')
    expect(plan.description).toBeNull()
    expect(drafts[0].categoryName).toBe('Groceries')
    expect(drafts[0].description).toBe('Imported')
  })

  it('reads category synonyms for subscriptions and budgets', () => {
    const subs = mapSheetToSubscriptions(
      parseDelimitedText('Service,Price,Group\nNetflix,15.99,Streaming', 'csv'),
      TODAY,
    )
    expect(subs.drafts[0].categoryName).toBe('Streaming')

    const budgets = mapSheetToBudgets(
      parseDelimitedText('Budget,Limit\nFood run,400', 'csv'),
      TODAY,
    )
    expect(budgets.drafts[0]).toMatchObject({ name: 'Food run', limitAmount: 400 })
  })
})

describe('column plan overrides', () => {
  const sheet = parseDelimitedText(
    'Date,Description,Amount,Fee\n2026-09-02,Kroger,54.20,3.00',
    'csv',
  )

  it('pins a role to a chosen header', () => {
    const plan = planColumns(sheet, 'transactions', { amount: 'Fee' })
    expect(plan.amount).toBe('Fee')
    expect(mapSheetToTransactions(sheet, TODAY, { amount: 'Fee' }).drafts[0].amount).toBe(3)
  })

  it('disables a role with null and ignores unknown headers', () => {
    expect(planColumns(sheet, 'transactions', { date: null }).date).toBeNull()
    expect(mapSheetToTransactions(sheet, TODAY, { date: null }).drafts[0].date).toBe(TODAY)
    expect(planColumns(sheet, 'transactions', { amount: 'Nope' }).amount).toBeNull()
  })

  it('lets one column serve two roles when the user says so', () => {
    const budgetSheet = parseDelimitedText('Category,Limit\nGroceries,400', 'csv')
    const { drafts, plan } = mapSheetToBudgets(budgetSheet, TODAY, { name: 'Category' })
    expect(plan.name).toBe('Category')
    expect(drafts[0]).toMatchObject({ name: 'Groceries', limitAmount: 400 })
  })

  it('exposes required roles per target for the override UI', () => {
    expect(TARGET_ROLES.transactions.filter((r) => r.required).map((r) => r.key)).toEqual([
      'amount',
    ])
    expect(TARGET_ROLES.budgets.filter((r) => r.required).map((r) => r.key)).toEqual([
      'name',
      'limitAmount',
    ])
    expect(TARGET_ROLES.transactions.some((r) => r.key === 'category')).toBe(true)
    expect(TARGET_ROLES.subscriptions.some((r) => r.key === 'category')).toBe(true)
    expect(TARGET_ROLES.budgets.some((r) => r.key === 'endDate')).toBe(true)
    expect(TARGET_ROLES.budgets.some((r) => r.key === 'period')).toBe(false)
  })
})

describe('mapSheetForTarget', () => {
  it('tags the result so callers can commit without re-mapping', () => {
    const sheet = parseDelimitedText('Name,Amount\nHulu,17.99', 'csv')
    const mapping = mapSheetForTarget(sheet, 'subscriptions', TODAY)
    expect(mapping.target).toBe('subscriptions')
    expect(mapping.drafts).toHaveLength(1)
    expect(mapping.skipped).toBe(0)
  })
})
