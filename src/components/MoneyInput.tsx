import { useState, type InputHTMLAttributes, type Ref } from 'react'
import { parseAmountInput } from '../domain/money'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: number | null
  onChange: (cents: number | null) => void
  ref?: Ref<HTMLInputElement>
}

const toText = (cents: number | null) => (cents == null ? '' : (cents / 100).toFixed(2).replace('.', ','))

/** Free-text euro input; keeps what the user typed and reports cents (null when invalid/empty). */
export function MoneyInput({ value, onChange, className = '', ref, ...rest }: Props) {
  const [text, setText] = useState(() => toText(value))
  const [lastValue, setLastValue] = useState(value)

  // Sync when the parent changes the value from outside (e.g. form reset).
  if (value !== lastValue) {
    setLastValue(value)
    if (value !== parseAmountInput(text)) setText(toText(value))
  }

  const invalid = text.trim() !== '' && parseAmountInput(text) === null

  return (
    <input
      {...rest}
      ref={ref}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={text}
      aria-invalid={invalid || undefined}
      onChange={(e) => {
        const parsed = parseAmountInput(e.target.value)
        setText(e.target.value)
        setLastValue(parsed)
        onChange(parsed)
      }}
      className={`rounded-md border px-3 py-2 text-right tabular-nums focus:outline-none ${
        invalid ? 'border-red-500 focus:border-red-600' : 'border-slate-300 focus:border-slate-500'} ${className}`}
    />
  )
}
