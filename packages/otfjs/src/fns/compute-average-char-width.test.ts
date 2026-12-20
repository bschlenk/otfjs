import { describe, expect, it } from 'vitest'

import { computeAverageCharWidth } from './compute-average-char-width.js'

describe('computeAverageCharWidth', () => {
  it('averages the advances, leaving out zero ones', () => {
    expect(computeAverageCharWidth([0, 500, 600, 0, 700])).toBe(600)
  })

  it('rounds halves up', () => {
    expect(computeAverageCharWidth([500, 501])).toBe(501)
  })

  it('gives 0 if every advance is zero', () => {
    expect(computeAverageCharWidth([0, 0])).toBe(0)
  })
})
