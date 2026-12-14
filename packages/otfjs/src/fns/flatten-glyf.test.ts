import { describe, expect, it } from 'vitest'

import { buildFont } from '../font-builder.js'
import { FontHandle } from '../font-handle.js'
import { emptyGlyf } from '../glyf/glyf.utils.js'
import {
  component,
  compositeGlyf,
  headTable,
  hheaTable,
  hmtxTable,
  maxpTable,
  simpleGlyf,
} from '../test-utils.js'
import type { Glyf } from '../types.js'
import { compileGlyfLoca } from './compile-glyf-loca.js'
import { flattenGlyf } from './flatten-glyf.js'

const square = simpleGlyf([
  [0, 0],
  [100, 0],
  [100, 100],
  [0, 100],
])

const dot = simpleGlyf([
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
])

describe('flattenGlyf', () => {
  it('returns simple glyphs as they are', () => {
    expect(flattenGlyf(fontWith([square]), 1)).toEqual(square)
  })

  it('keeps a composite glyph’s own instructions', () => {
    const composite = compositeGlyf(
      [
        component({ argsAreXYValues: true, moreComponents: true }, 1, 0, 0),
        component({ argsAreXYValues: true, weHaveInstructions: true }, 2, 0, 0),
      ],
      [1, 2, 3],
    )
    const glyph = flattenGlyf(fontWith([square, dot, composite]), 3)
    expect(glyph.instructions).toEqual(new Uint8Array([1, 2, 3]))
  })

  it('offsets components by their x and y args', () => {
    const composite = compositeGlyf([
      component({ argsAreXYValues: true, moreComponents: true }, 1, 0, 0),
      component({ argsAreXYValues: true }, 2, 50, -20),
    ])
    const glyph = flattenGlyf(fontWith([square, dot, composite]), 3)
    expect(glyph.endPtsOfContours).toEqual([3, 7])
    expect(xys(glyph.points.slice(4))).toEqual([
      [50, -20],
      [60, -20],
      [60, -10],
      [50, -10],
    ])
  })

  it('scales a component before adding its offset', () => {
    const composite = compositeGlyf([
      component({ argsAreXYValues: true, weHaveAScale: true }, 2, 50, 0, [1.5]),
    ])
    const glyph = flattenGlyf(fontWith([square, dot, composite]), 3)
    expect(xys(glyph.points)).toEqual([
      [50, 0],
      [65, 0],
      [65, 15],
      [50, 15],
    ])
  })

  it('scales the offset too when the component says to', () => {
    const flags = {
      argsAreXYValues: true,
      weHaveAScale: true,
      scaledComponentOffset: true,
    }
    const composite = compositeGlyf([component(flags, 2, 50, 0, [1.5])])
    const glyph = flattenGlyf(fontWith([square, dot, composite]), 3)
    expect(xys(glyph.points)).toEqual([
      [75, 0],
      [90, 0],
      [90, 15],
      [75, 15],
    ])
  })

  it('rounds a scaled offset to the grid, but not the points', () => {
    // the offset scales to (6.25, 6.25) and rounds to (6, 6)
    const flags = {
      argsAreXYValues: true,
      roundXYToGrid: true,
      weHaveAScale: true,
      scaledComponentOffset: true,
    }
    const composite = compositeGlyf([component(flags, 2, 5, 5, [1.25])])
    const glyph = flattenGlyf(fontWith([square, dot, composite]), 3)
    expect(xys(glyph.points)).toEqual([
      [6, 6],
      [18.5, 6],
      [18.5, 18.5],
      [6, 18.5],
    ])
  })

  it('moves point-matched components onto the matched point', () => {
    // the dot's point 0 goes on the square's point 2, its top right corner
    const composite = compositeGlyf([
      component({ argsAreXYValues: true, moreComponents: true }, 1, 0, 0),
      component({}, 2, 2, 0),
    ])
    const glyph = flattenGlyf(fontWith([square, dot, composite]), 3)
    expect(xys(glyph.points.slice(4))).toEqual([
      [100, 100],
      [110, 100],
      [110, 110],
      [100, 110],
    ])
  })

  it('matches points after scaling the component', () => {
    // scaled 1.5x, the dot's point 2 is (15, 15), and goes on the origin
    const composite = compositeGlyf([
      component({ argsAreXYValues: true, moreComponents: true }, 1, 0, 0),
      component({ weHaveAScale: true }, 2, 0, 2, [1.5]),
    ])
    const glyph = flattenGlyf(fontWith([square, dot, composite]), 3)
    expect(xys(glyph.points.slice(4))).toEqual([
      [-15, -15],
      [0, -15],
      [0, 0],
      [-15, 0],
    ])
  })

  it('throws when components form a cycle', () => {
    const composite = compositeGlyf([
      component({ argsAreXYValues: true }, 1, 0, 0),
    ])
    expect(() => flattenGlyf(fontWith([composite]), 1)).toThrow(
      'its components may form a cycle',
    )
  })

  it('throws when a matched point doesn’t exist', () => {
    const composite = compositeGlyf([component({}, 1, 0, 0)])
    expect(() => flattenGlyf(fontWith([square, composite]), 2)).toThrow(
      "matches point 0 to component point 0, which doesn't exist",
    )
  })
})

/** A font whose glyph 0 is empty, followed by `glyphs`, all 500 wide. */
function fontWith(glyphs: Glyf[]) {
  const all = [emptyGlyf(), ...glyphs]
  const { glyf, loca, indexToLocFormat } = compileGlyfLoca(all)
  return new FontHandle(
    buildFont({
      tables: {
        glyf,
        loca,
        hmtx: hmtxTable(all.length, 500),
        head: headTable(indexToLocFormat),
        hhea: hheaTable(1),
        maxp: maxpTable(all.length),
      },
    }),
  )
}

function xys(points: { x: number; y: number }[]) {
  return points.map((p) => [p.x, p.y])
}
