import { describe, expect, it } from 'vitest'
import { monthName, sumTotals, totalsByMonth } from '../summary'

const entries = [
  { kind: 'income' as const, amount_cents: 300000, occurred_on: '2026-11-05' },
  { kind: 'expense' as const, amount_cents: 12550, occurred_on: '2026-11-30' },
  { kind: 'expense' as const, amount_cents: 5000, occurred_on: '2026-12-01' },
  { kind: 'income' as const, amount_cents: 1000, occurred_on: '2025-12-31' },
]

describe('summary', () => {
  it('adds everything that came in and went out', () => {
    expect(sumTotals(entries)).toEqual({ income: 301000, expense: 17550 })
    expect(sumTotals([])).toEqual({ income: 0, expense: 0 })
  })

  it('groups by month and year, newest first', () => {
    expect(totalsByMonth(entries)).toEqual([
      { month: '2026-12', income: 0, expense: 5000 },
      { month: '2026-11', income: 300000, expense: 12550 },
      { month: '2025-12', income: 1000, expense: 0 },
    ])
  })

  it('names months in Portuguese without shifting them', () => {
    expect(monthName('2026-01')).toBe('Janeiro')
  })
})
