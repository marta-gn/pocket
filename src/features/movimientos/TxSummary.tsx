import { Amount } from '../../components/Amount'

/** Income, expenses and balance of the movements matching the filters, as three tiles. */
export function TxSummary({ sums }: { sums: { income: number; expense: number; balance: number } }) {
  const tiles = [
    { label: 'Ingresos', node: <Amount cents={sums.income} type="income" /> },
    { label: 'Gastos', node: <Amount cents={sums.expense} type="expense" /> },
    { label: 'Balance', node: <Amount cents={sums.balance} /> },
  ]
  return (
    <dl data-testid="tx-sums" className="grid grid-cols-3 gap-3">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{t.label}</dt>
          <dd className="mt-1 truncate text-base font-semibold sm:text-xl">{t.node}</dd>
        </div>
      ))}
    </dl>
  )
}
