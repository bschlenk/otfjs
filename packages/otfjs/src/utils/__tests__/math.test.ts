import { describe, expect, it } from 'vitest'

import { roundToUnit } from '../math.js'

describe('roundToUnit', () => {
  it('rounds halves up', () => {
    expect(roundToUnit(2.5)).toBe(3)
    expect(roundToUnit(-2.5)).toBe(-2)
  })

  it('never gives -0', () => {
    expect(Object.is(roundToUnit(-0.4), 0)).toBe(true)
    expect(Object.is(roundToUnit(-0.5), 0)).toBe(true)
    expect(Object.is(roundToUnit(-0), 0)).toBe(true)
  })

  it('rounds values just below a half down', () => {
    expect(roundToUnit(0.49999999999999994)).toBe(0)
  })
})
