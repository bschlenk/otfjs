import { Reader } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import { emptyGlyf } from '../glyf/glyf.utils.js'
import { writeGlyfTableWithOffsets } from '../glyf/glyf.write.js'
import { readGlyfTable } from '../tables/glyf.js'
import { component, compositeGlyf, simpleGlyf } from '../test-utils.js'
import { computeGlyfBounds } from './compute-glyf-bounds.js'

const square = simpleGlyf([
  [0, 0],
  [100, 0],
  [100, 100],
  [0, 100],
])

describe('computeGlyfBounds', () => {
  it('measures points, not the stored bounds', () => {
    const glyph = { ...square, xMin: 5, yMin: 5, xMax: 5, yMax: 5 }
    expect(computeGlyfBounds([glyph])).toEqual([
      { xMin: 0, yMin: 0, xMax: 100, yMax: 100 },
    ])
  })

  it('gives null for glyphs without points', () => {
    expect(computeGlyfBounds([emptyGlyf()])).toEqual([null])
  })

  it('measures composites with their components transformed', () => {
    // scaled 1.25x, the square spans 0 to 125, then moves by (-10, 20)
    const flags = { argsAreXYValues: true, weHaveAScale: true }
    const composite = compositeGlyf([component(flags, 0, -10, 20, [1.25])])
    expect(computeGlyfBounds([square, composite])[1]).toEqual({
      xMin: -10,
      yMin: 20,
      xMax: 115,
      yMax: 145,
    })
  })

  it('rounds halves up', () => {
    // scaled 0.625x, the square spans 0 to 62.5
    const flags = { argsAreXYValues: true, weHaveAScale: true }
    const composite = compositeGlyf([component(flags, 0, 0, -1, [0.625])])
    expect(computeGlyfBounds([square, composite])[1]).toEqual({
      xMin: 0,
      yMin: -1,
      xMax: 63,
      yMax: 62,
    })
  })

  it('takes a glyf table read from a font', () => {
    const { data, offsets } = writeGlyfTableWithOffsets([emptyGlyf(), square])
    const glyf = readGlyfTable(new Reader(data), offsets)
    expect(computeGlyfBounds(glyf)).toEqual([
      null,
      { xMin: 0, yMin: 0, xMax: 100, yMax: 100 },
    ])
  })

  it('throws for components of glyphs that don’t exist', () => {
    const composite = compositeGlyf([
      component({ argsAreXYValues: true }, 5, 0, 0),
    ])
    expect(() => computeGlyfBounds([composite])).toThrow(/out of range/)
  })
})
