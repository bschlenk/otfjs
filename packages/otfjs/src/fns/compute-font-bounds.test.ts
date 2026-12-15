import { describe, expect, it } from 'vitest'

import { computeFontBounds } from './compute-font-bounds.js'

describe('computeFontBounds', () => {
  it('combines the bounds of every glyph with an outline', () => {
    const bounds = computeFontBounds([
      { xMin: 0, yMin: -10, xMax: 50, yMax: 700 },
      null,
      { xMin: -20, yMin: 0, xMax: 600, yMax: 500 },
    ])
    expect(bounds).toEqual({ xMin: -20, yMin: -10, xMax: 600, yMax: 700 })
  })

  it('gives zeros when no glyph has an outline', () => {
    expect(computeFontBounds([null, null])).toEqual({
      xMin: 0,
      yMin: 0,
      xMax: 0,
      yMax: 0,
    })
  })
})
