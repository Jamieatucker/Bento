import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  FormEvent,
  ButtonHTMLAttributes,
} from 'react'

interface FieldProps {
  label: string
  hint?: string
  children: ReactNode
}

export function Field({ label, hint, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5 font-body text-base text-mute">
      <span className="font-body text-base font-semibold tracking-wide text-cyan">{label}</span>
      {children}
      {hint ? <span className="text-base text-mute">{hint}</span> : null}
    </label>
  )
}

const inputClass =
  'min-h-11 w-full rounded-sm border-2 border-grey/60 bg-void px-3 py-2 font-body text-lg text-ink outline-none focus-visible:border-cyan'

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputClass} ${props.className ?? ''}`} />
}

export function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputClass} ${props.className ?? ''}`} />
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${inputClass} ${props.className ?? ''}`} />
}

interface FormShellProps {
  onSubmit: (e: FormEvent) => void
  children: ReactNode
  submitLabel: string
}

export function FormShell({ onSubmit, children, submitLabel }: FormShellProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-4 rounded-sm border-2 border-dashed border-cyan/40 bg-void/60 p-4 sm:grid-cols-2"
    >
      {children}
      <div className="sm:col-span-2">
        <button type="submit" className="ft-btn ft-btn-primary w-full sm:w-auto">
          {submitLabel}
        </button>
      </div>
    </form>
  )
}

interface InlineDateFieldProps {
  label: string
  value: string
  hideLabel?: boolean
  onCommit: (next: string) => void
}

/** Date cell that writes straight to the store; ignores incomplete/cleared input. */
export function InlineDateField({ label, value, hideLabel, onCommit }: InlineDateFieldProps) {
  return (
    <label className="flex flex-wrap items-center gap-2 font-body text-base font-semibold text-cyan">
      {hideLabel ? null : <span>{label}</span>}
      <input
        type="date"
        value={value}
        aria-label={label}
        onChange={(e) => {
          const next = e.target.value
          if (/^\d{4}-\d{2}-\d{2}$/.test(next)) onCommit(next)
        }}
        className="min-h-11 rounded-sm border-2 border-grey/60 bg-void px-3 py-2 font-body text-lg font-normal text-ink outline-none focus-visible:border-cyan"
      />
    </label>
  )
}

export function DangerButton(
  props: ButtonHTMLAttributes<HTMLButtonElement> & { label?: string },
) {
  const { label = 'Delete', className, ...rest } = props
  return (
    <button type="button" className={`ft-btn ft-btn-danger ${className ?? ''}`} {...rest}>
      {label}
    </button>
  )
}
