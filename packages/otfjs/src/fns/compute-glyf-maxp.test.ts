import { describe, expect, it } from 'vitest'

import { emptyGlyf } from '../glyf/glyf.utils.js'
import { component, compositeGlyf, simpleGlyf } from '../test-utils.js'
import type { GlyfSimple } from '../types.js'
import { computeGlyfMaxp } from './compute-glyf-maxp.js'

const xy = { argsAreXYValues: true }
const more = { argsAreXYValues: true, moreComponents: true }

const triangle = simpleGlyf([
  [0, 0],
  [10, 0],
  [5, 10],
])

const twoSquares: GlyfSimple = {
  ...simpleGlyf([
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
    [20, 0],
    [30, 0],
    [30, 10],
    [20, 10],
  ]),
  endPtsOfContours: [3, 7],
  instructions: new Uint8Array(4),
}

describe('computeGlyfMaxp', () => {
  it('finds the most points and contours in a simple glyph', () => {
    expect(computeGlyfMaxp([emptyGlyf(), triangle, twoSquares])).toEqual({
      numGlyphs: 3,
      maxPoints: 8,
      maxContours: 2,
      maxCompositePoints: 0,
      maxCompositeContours: 0,
      maxComponentElements: 0,
      maxComponentDepth: 0,
      maxSizeOfInstructions: 4,
    })
  })

  it('counts composites with their components merged', () => {
    const pair = compositeGlyf([
      component(more, 0, 0, 0),
      component(xy, 1, 0, 0),
    ])
    const nested = compositeGlyf(
      [component(more, 2, 0, 0), component(xy, 0, 0, 0)],
      [1, 2, 3, 4, 5],
    )
    expect(computeGlyfMaxp([triangle, twoSquares, pair, nested])).toEqual({
      numGlyphs: 4,
      maxPoints: 8,
      maxContours: 2,
      maxCompositePoints: 14,
      maxCompositeContours: 4,
      maxComponentElements: 2,
      maxComponentDepth: 2,
      maxSizeOfInstructions: 5,
    })
  })

  it('throws for components that refer back to their glyph', () => {
    const cycle = compositeGlyf([component(xy, 0, 0, 0)])
    expect(() => computeGlyfMaxp([cycle])).toThrow(/cycle/)
  })
})
