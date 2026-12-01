import type { Transaction } from '@/types/api'

export interface Totals {
  income: number
  expense: number
}

export interface MonthTotals extends Totals {
  month: string // AAAA-MM
}

type Entry = Pick<Transaction, 'kind' | 'amount_cents' | 'occurred_on'>

export function sumTotals(entries: Entry[]): Totals {
  const totals = { income: 0, expense: 0 }
  for (const entry of entries) totals[entry.kind] += entry.amount_cents
  return totals
}

// Meses com movimentação, do mais recente para o mais antigo
export function totalsByMonth(entries: Entry[]): MonthTotals[] {
  const months = new Map<string, MonthTotals>()

  for (const entry of entries) {
    const month = entry.occurred_on.slice(0, 7)
    const totals = months.get(month) ?? { month, income: 0, expense: 0 }
    totals[entry.kind] += entry.amount_cents
    months.set(month, totals)
  }

  return [...months.values()].sort((a, b) => b.month.localeCompare(a.month))
}

const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' })

export function monthName(month: string): string {
  const name = monthFormatter.format(new Date(`${month}-01T00:00:00Z`))
  return name.charAt(0).toUpperCase() + name.slice(1)
}
