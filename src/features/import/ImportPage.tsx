import { useCallback, useMemo, useState, type DragEvent } from 'react'
import { HudPanel } from '../../components/HudPanel'
import { Field, SelectInput } from '../../components/FormControls'
import {
  budgetsRepo,
  categoriesRepo,
  categoryKey,
  getUncategorizedId,
  subscriptionsRepo,
  transactionsRepo,
  BULK_CHUNK_SIZE,
} from '../../db/repositories'
import { useCrudSubmit } from '../../hooks/useCrudForm'
import {
  buildBackup,
  downloadBackupFile,
  parseBackupJson,
  restoreBackup,
} from '../../lib/backup'
import { todayIsoDate } from '../../lib/id'
import { describeWriteResult, emptyWriteResult } from '../../lib/importMatch'
import { RemovedTripsPanel } from './RemovedTripsPanel'
import { TripRetentionSetting } from './TripRetentionSetting'
import {
  describePlan,
  detectSpreadsheetKind,
  importColumnHint,
  mapSheetForTarget,
  parseSpreadsheetFile,
  TARGET_ROLES,
  type ColumnOverrides,
  type ImportTarget,
  type ParsedSheet,
} from '../../lib/spreadsheetParse'

const SPREADSHEET_ACCEPT =
  '.csv,.tsv,.xlsx,text/csv,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel'

const TARGETS: { id: ImportTarget; label: string }[] = [
  { id: 'transactions', label: 'Transactions' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'budgets', label: 'Trip budgets' },
]

const AUTO_OPTION = '__auto__'
const NONE_OPTION = '__none__'

export function ImportPage() {
  const [sheet, setSheet] = useState<ParsedSheet | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [progress, setProgress] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [target, setTarget] = useState<ImportTarget>('transactions')
  const [overrides, setOverrides] = useState<ColumnOverrides>({})
  const importSubmit = useCrudSubmit()
  const backupSubmit = useCrudSubmit()
  const { setError: setImportError } = importSubmit

  // Mapped once per (sheet, target, overrides) and reused verbatim on commit,
  // so a large workbook is never mapped twice.
  const mapping = useMemo(() => {
    if (!sheet || sheet.rows.length === 0) return null
    return mapSheetForTarget(sheet, target, todayIsoDate(), overrides)
  }, [sheet, target, overrides])

  const roles = TARGET_ROLES[target]
  const overrideCount = Object.keys(overrides).length
  const missingRequired = mapping
    ? roles.filter((r) => r.required && !mapping.plan[r.key]).map((r) => r.label)
    : []

  const resetSheet = useCallback(() => {
    setSheet(null)
    setFileName(null)
    setOverrides({})
  }, [])

  const onFile = useCallback(
    async (file: File | null) => {
      setMessage(null)
      setProgress(null)
      setImportError(null)
      resetSheet()
      if (!file) return

      const kind = detectSpreadsheetKind(file.name, file.type)
      if (!kind) {
        setImportError(
          `Unsupported file "${file.name}". Use .csv, .tsv, or .xlsx (MIME: ${file.type || 'unknown'}).`,
        )
        return
      }

      try {
        const parsed = await parseSpreadsheetFile(file)
        setSheet(parsed)
        setFileName(file.name)
        if (parsed.rows.length === 0) {
          setImportError('File parsed but no data rows found. Check headers on row 1.')
        }
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Failed to parse file')
      }
    },
    [resetSheet, setImportError],
  )

  function setRole(role: string, value: string) {
    setOverrides((prev) => {
      const next = { ...prev }
      if (value === AUTO_OPTION) delete next[role]
      else next[role] = value === NONE_OPTION ? null : value
      return next
    })
  }

  function roleValue(role: string): string {
    const override = overrides[role]
    if (override === undefined) return AUTO_OPTION
    return override === null ? NONE_OPTION : override
  }

  async function commitImport() {
    if (!sheet || !mapping) return
    const uncategorized = getUncategorizedId()

    await importSubmit.submit({
      failureMessage: 'Import failed',
      onSubmit: async () => {
        setProgress(null)
        if (mapping.drafts.length === 0) {
          const need = missingRequired.length
            ? `Missing required column(s): ${missingRequired.join(', ')}.`
            : 'Every row was missing a required value.'
          throw new Error(`No ${target} rows mapped. ${need} Detected → ${describePlan(mapping.plan)}`)
        }

        // Names → IDs in one pass (creating unseen categories) before writing.
        const categoryNames: (string | null)[] = []
        for (const draft of mapping.drafts) categoryNames.push(draft.categoryName)
        const catMap = await categoriesRepo.ensureMany(categoryNames)
        const idFor = (name: string | null) =>
          (name ? catMap.get(categoryKey(name)) : null) ?? uncategorized

        const total = mapping.drafts.length
        const onProgress = (written: number) => {
          if (total > BULK_CHUNK_SIZE) setProgress(`Writing ${written} / ${total}…`)
        }

        let write = emptyWriteResult()
        if (mapping.target === 'transactions') {
          write = await transactionsRepo.bulkAdd(
            mapping.drafts.map(({ categoryName, ...d }) => ({
              ...d,
              categoryId: idFor(categoryName),
              subscriptionId: null as string | null,
            })),
            onProgress,
          )
        } else if (mapping.target === 'subscriptions') {
          write = await subscriptionsRepo.bulkAdd(
            mapping.drafts.map(({ categoryName, ...d }) => ({
              ...d,
              categoryId: idFor(categoryName),
            })),
            onProgress,
          )
        } else {
          write = await budgetsRepo.bulkAdd(
            mapping.drafts.map(({ categoryName: _ignored, ...d }) => ({
              ...d,
              categoryId: null,
              cashOnHand: 0,
              plannedItems: [],
            })),
            onProgress,
          )
        }

        const skippedNote =
          mapping.skipped > 0 ? ` Skipped ${mapping.skipped} row(s) missing required values.` : ''
        const catNote = catMap.size > 0 ? ` Linked ${catMap.size} categor${catMap.size === 1 ? 'y' : 'ies'} from the sheet.` : ''
        setProgress(null)
        setMessage(
          `Imported ${write.written} ${target.slice(0, -1)}(s) from ${sheet.kind.toUpperCase()}.${describeWriteResult(write)}${skippedNote}${catNote} Dates that were blank default to today — edit them in the ${target} tab.`,
        )
        resetSheet()
      },
    })
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0] ?? null
    void onFile(file)
  }

  async function exportBackup() {
    setMessage(null)
    await backupSubmit.submit({
      failureMessage: 'Backup export failed',
      onSubmit: async () => {
        const backup = await buildBackup()
        downloadBackupFile(backup)
        setMessage(
          `Exported JSON backup (${backup.categories.length} cats · ${backup.transactions.length} txns).`,
        )
      },
    })
  }

  async function onBackupFile(file: File | null) {
    setMessage(null)
    backupSubmit.setError(null)
    if (!file) return
    await backupSubmit.submit({
      failureMessage: 'Backup restore failed',
      onSubmit: async () => {
        const text = await file.text()
        const backup = parseBackupJson(text)
        await restoreBackup(backup)
        setMessage(`Restored backup from ${backup.exportedAt} (replaced local stores).`)
      },
    })
  }

  return (
    <div className="space-y-5">
      <HudPanel
        title="Settings · Import spreadsheet"
        subtitle="Accepts .csv, .tsv, and .xlsx — commit rows to transactions, subscriptions, or trip budgets. SheetJS loads only for .xlsx."
      >
        <p className="mb-4 font-body text-lg leading-relaxed text-mute">
          Security: only import spreadsheets you trust. Excel files are read on this device with
          SheetJS 0.20.3 (the build that fixes the prototype-pollution and ReDoS advisories in the
          old 0.18.5 package). Files over 15 MB are rejected, and nothing is uploaded.
        </p>

        <div className="mb-4 max-w-sm">
          <Field label="Commit target">
            <SelectInput
              data-testid="import-target"
              value={target}
              onChange={(e) => {
                setTarget(e.target.value as ImportTarget)
                setOverrides({})
              }}
            >
              {TARGETS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </SelectInput>
          </Field>
          <p className="mt-2 font-body text-base text-mute">{importColumnHint(target)}</p>
        </div>

        <label
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`flex min-h-11 cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed px-4 py-10 text-center transition ${
            dragOver
              ? 'border-cyan bg-cyan/10 shadow-hud'
              : 'border-cyan/50 bg-void hover:border-cyan hover:shadow-hud'
          }`}
        >
          <span className="font-display text-xl text-cyan">Drop or select a file</span>
          <span className="font-body text-lg text-mute">.csv · .tsv · .xlsx</span>
          <input
            type="file"
            data-testid="import-file"
            accept={SPREADSHEET_ACCEPT}
            className="sr-only"
            onChange={(e) => {
              void onFile(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
        </label>

        {fileName ? (
          <p className="mt-3 font-body text-lg text-mute">
            Loaded: <span className="text-ink">{fileName}</span>
            {sheet
              ? ` · ${sheet.kind} · ${sheet.rows.length} rows · ${sheet.headers.length} cols`
              : ''}
          </p>
        ) : null}

        {sheet && sheet.headers.length > 0 ? (
          <div className="mt-4 overflow-x-auto border-2 border-cyan/30">
            <table className="w-full min-w-[28rem] text-left font-body text-lg">
              <thead className="bg-cyan/10 text-cyan">
                <tr>
                  {sheet.headers.map((h) => (
                    <th key={h} className="px-2 py-2 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sheet.rows.slice(0, 8).map((row, i) => (
                  <tr key={i} className="border-t border-cyan/10 text-ink">
                    {sheet.headers.map((h) => (
                      <td key={h} className="px-2 py-1.5">
                        {row[h] == null ? '—' : String(row[h])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {sheet.rows.length > 8 ? (
              <p className="px-2 py-2 text-mute">
                Previewing first 8 of {sheet.rows.length} rows.
              </p>
            ) : null}
          </div>
        ) : null}

        {sheet && mapping ? (
          <div className="mt-4 border-2 border-cyan/30 bg-void p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-body text-lg font-semibold text-cyan">
                Column mapping — override any wrong guess
              </p>
              {overrideCount > 0 ? (
                <button
                  type="button"
                  className="ft-btn ft-btn-primary"
                  onClick={() => setOverrides({})}
                >
                  Reset to auto ({overrideCount})
                </button>
              ) : null}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {roles.map((role) => (
                <Field key={role.key} label={role.required ? `${role.label} *` : role.label}>
                  <SelectInput
                    data-testid={`role-${role.key}`}
                    value={roleValue(role.key)}
                    onChange={(e) => setRole(role.key, e.target.value)}
                  >
                    <option value={AUTO_OPTION}>
                      Auto → {mapping.plan[role.key] ?? 'none found'}
                    </option>
                    <option value={NONE_OPTION}>— none —</option>
                    {sheet.headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              ))}
            </div>

            <p
              data-testid="mapping-preview"
              className="mt-3 font-body text-lg leading-relaxed text-cyan"
            >
              <span className={mapping.drafts.length ? 'text-cyan' : 'text-danger'}>
                {mapping.drafts.length} of {sheet.rows.length} row(s) will import
              </span>
              {missingRequired.length > 0
                ? ` · missing required: ${missingRequired.join(', ')}`
                : ''}
            </p>
          </div>
        ) : null}

        {sheet && sheet.rows.length > 0 ? (
          <button
            type="button"
            data-testid="commit-import"
            className="ft-btn ft-btn-primary mt-4"
            disabled={importSubmit.busy}
            onClick={() => void commitImport()}
          >
            {importSubmit.busy ? 'Writing…' : `Commit rows → ${target}`}
          </button>
        ) : null}

        {progress ? <p className="mt-3 font-body text-lg text-cyan">{progress}</p> : null}
        {message ? (
          <p data-testid="import-message" className="mt-3 font-body text-lg text-cyan" role="status">
            {message}
          </p>
        ) : null}
        {importSubmit.error ? (
          <p data-testid="import-error" className="mt-3 font-body text-lg text-danger" role="alert">
            Error: {importSubmit.error}
          </p>
        ) : null}
      </HudPanel>

      <TripRetentionSetting />
      <RemovedTripsPanel />

      <HudPanel
        title="Settings · JSON snapshot"
        subtitle="Download a JSON of the current snapshot to reuse later — for example on a trip — or restore one onto this device."
      >
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="ft-btn ft-btn-primary"
            disabled={backupSubmit.busy}
            onClick={() => void exportBackup()}
          >
            {backupSubmit.busy ? 'Working…' : 'Download backup .json'}
          </button>
          <label className="ft-btn ft-btn-primary cursor-pointer">
            Restore backup .json
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => {
                void onBackupFile(e.target.files?.[0] ?? null)
                e.target.value = ''
              }}
            />
          </label>
        </div>
        <p className="mt-3 font-body text-lg text-mute">
          Restore replaces categories, subscriptions, trip budgets, and transactions.
          Removed trips in the file replace the 30-day list; a backup from before that
          list leaves it as it is. Prefer exporting before restore.
        </p>
        {backupSubmit.error ? (
          <p className="mt-3 font-body text-lg text-danger" role="alert">
            Error: {backupSubmit.error}
          </p>
        ) : null}
      </HudPanel>
    </div>
  )
}

export { ImportPage as default }
