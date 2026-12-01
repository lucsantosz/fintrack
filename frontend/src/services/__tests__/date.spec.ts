import { describe, expect, it } from 'vitest'
import { dateError, formatDate } from '../date'

describe('date', () => {
  it('accepts real dates up to the limit', () => {
    expect(dateError('2026-11-30', '2026-11-30')).toBeNull()
    expect(dateError('2024-02-29', '2026-11-30')).toBeNull()
  })

  it('rejects incomplete, impossible, old and future dates', () => {
    for (const value of ['', '2026-02-29', '2026-13-01', '1999-12-31', '2026-12-01']) {
      expect(dateError(value, '2026-11-30')).not.toBeNull()
    }
  })

  it('formats without shifting the day', () => {
    expect(formatDate('2026-11-01')).toBe('01/11/2026')
  })
})
