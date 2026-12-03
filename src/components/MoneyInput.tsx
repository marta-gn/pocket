import { useId, useState, type InputHTMLAttributes, type Ref } from 'react'
import {
  evaluateAmountExpression, formatEUR, isAmountExpression, isIncompleteExpression, parseAmountInput,
} from '../domain/money'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: number | null
  onChange: (cents: number | null) => void
  /** Accept calculations that start with "+" (e.g. "+12,50+3*2"): shows the result above the
   * input, on its label's line, and replaces the text with it on blur. */
  allowMath?: boolean
  ref?: Ref<HTMLInputElement>
}

const toText = (cents: number | null) => (cents == null ? '' : (cents / 100).toFixed(2).replace('.', ','))

/** Free-text euro input; keeps what the user typed and reports cents (null when invalid/empty). */
export function MoneyInput({ value, onChange, allowMath = false, className = '', ref, onBlur, ...rest }: Props) {
  const [text, setText] = useState(() => toText(value))
  const [lastValue, setLastValue] = useState(value)
  const hintId = useId()

  const isMath = allowMath && isAmountExpression(text)
  const parse = (s: string) => (allowMath && isAmountExpression(s) ? evaluateAmountExpression(s) : parseAmountInput(s))
  const parsed = parse(text)

  // Sync when the parent changes the value from outside (e.g. form reset).
  if (value !== lastValue) {
    setLastValue(value)
    if (value !== parsed) setText(toText(value))
  }

  // An operator at the end means the user is still typing the calculation: not an error yet.
  const invalid = text.trim() !== '' && parsed === null && !(isMath && isIncompleteExpression(text))

  const input = (
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode={allowMath ? 'text' : 'decimal'}
      autoComplete="off"
      value={text}
      aria-invalid={invalid || undefined}
      aria-describedby={isMath ? hintId : rest['aria-describedby']}
      onChange={(e) => {
        const cents = parse(e.target.value)
        setText(e.target.value)
        setLastValue(cents)
        onChange(cents)
      }}
      onBlur={(e) => {
        if (isMath && parsed !== null) setText(toText(parsed))
        onBlur?.(e)
      }}
      className={`rounded-xl border px-3 py-2 text-right tabular-nums focus:outline-none ${
        invalid ? 'border-red-500 focus:border-red-600' : 'border-transparent bg-slate-100 focus:border-slate-400'} ${className}`}
    />
  )

  if (!allowMath) return input
  // The result floats above the input's right edge (on its label's line), so the layout never shifts.
  return (
    <span className="relative block">
      {input}
      <span id={hintId} aria-live="polite"
        className="pointer-events-none absolute right-0 bottom-full mb-1 text-xs leading-5 font-medium tabular-nums text-slate-500">
        {isMath && parsed !== null ? `= ${formatEUR(parsed)}` : ''}
      </span>
    </span>
  )
}
