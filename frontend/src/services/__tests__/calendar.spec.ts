import { describe, expect, it } from 'vitest'
import { calendarDays, monthRange } from '../date'

describe('calendar', () => {
  it('places the first day on the right weekday', () => {
    // 1º de dezembro de 2026 é uma terça-feira
    const days = calendarDays(2026, 12)
    expect(days.slice(0, 3)).toEqual([null, null, '2026-12-01'])
    expect(days[days.length - 1]).toBe('2026-12-31')
  })

  it('handles leap years', () => {
    expect(calendarDays(2024, 2).slice(-1)[0]).toBe('2024-02-29')
    expect(calendarDays(2026, 2).slice(-1)[0]).toBe('2026-02-28')
  })

  it('returns the current and previous month, across years', () => {
    expect(monthRange(0, '2026-12-01')).toEqual({ from: '2026-12-01', to: '2026-12-01' })
    expect(monthRange(-1, '2027-01-15')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
  })
})
