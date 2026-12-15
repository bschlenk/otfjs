import { describe, expect, it } from 'vitest'

import { compileHorizontalMetrics } from './compile-horizontal-metrics.js'

const box = (xMin: number, xMax: number) => ({ xMin, yMin: 0, xMax, yMax: 10 })

describe('compileHorizontalMetrics', () => {
  it('sets each left side bearing to the glyph’s xMin', () => {
    const { hmtx } = compileHorizontalMetrics(
      [500, 600, 700],
      [box(10, 400), null, box(-20, 650)],
    )
    expect(hmtx.longHorMetrics).toEqual([
      { advanceWidth: 500, leftSideBearing: 10 },
      { advanceWidth: 600, leftSideBearing: 0 },
      { advanceWidth: 700, leftSideBearing: -20 },
    ])
    expect(hmtx.leftSideBearings).toEqual([])
  })

  it('stores advances repeated at the end once', () => {
    const { hmtx, hhea } = compileHorizontalMetrics(
      [500, 600, 600, 600],
      [box(0, 1), box(1, 2), box(2, 3), box(3, 4)],
    )
    expect(hhea.numberOfHMetrics).toBe(2)
    expect(hmtx.longHorMetrics).toEqual([
      { advanceWidth: 500, leftSideBearing: 0 },
      { advanceWidth: 600, leftSideBearing: 1 },
    ])
    expect(hmtx.leftSideBearings).toEqual([2, 3])
  })

  it('keeps one advance when every glyph has the same', () => {
    const { hhea } = compileHorizontalMetrics([500, 500], [null, null])
    expect(hhea.numberOfHMetrics).toBe(1)
  })

  it('finds the hhea extremes of glyphs with outlines', () => {
    const { hhea } = compileHorizontalMetrics(
      [500, 900, 300],
      [box(10, 450), null, box(-20, 330)],
    )
    expect(hhea).toEqual({
      numberOfHMetrics: 3,
      advanceWidthMax: 900,
      minLeftSideBearing: -20,
      minRightSideBearing: -30,
      xMaxExtent: 450,
    })
  })

  it('gives zero side bearings and extent when no glyph has an outline', () => {
    const { hhea } = compileHorizontalMetrics([250], [null])
    expect(hhea).toEqual({
      numberOfHMetrics: 1,
      advanceWidthMax: 250,
      minLeftSideBearing: 0,
      minRightSideBearing: 0,
      xMaxExtent: 0,
    })
  })

  it('throws when the advances and bounds don’t line up', () => {
    expect(() => compileHorizontalMetrics([500, 500], [null])).toThrow(
      /2 advance widths for 1 glyphs/,
    )
  })
})
