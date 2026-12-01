import { describe, expect, it } from 'vitest'
import { centsToInput, formatCents, parseCents } from '../money'

describe('money', () => {
  it('converts Brazilian amounts to cents', () => {
    expect(parseCents('125,50')).toBe(12550)
    expect(parseCents('1.234,5')).toBe(123450)
    expect(parseCents('80')).toBe(8000)
    expect(parseCents('0,29')).toBe(29)
  })

  it('rejects invalid, ambiguous or out of range amounts', () => {
    for (const value of ['', '0', '-5', 'abc', '12.50', '1,234', '10000000,01']) {
      expect(parseCents(value)).toBeNull()
    }
  })

  it('formats cents', () => {
    expect(formatCents(12550).replace(/\s/g, ' ')).toBe('R$ 125,50')
    expect(centsToInput(12550)).toBe('125,50')
  })
})
