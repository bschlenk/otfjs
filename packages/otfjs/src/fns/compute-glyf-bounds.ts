import { flattenComposite } from '../glyf/glyf.composite.js'
import { asGlyfTable } from '../glyf/glyf.table.js'
import type { GlyfTable } from '../tables/glyf.js'
import type { Glyf, GlyphBounds } from '../types.js'

/**
 * Each glyph's bounds, found from its points rather than the bounds it
 * stores, so they're right for glyphs that were built or edited. Composite
 * glyphs are measured with their components transformed. Glyphs without
 * points, like the space, get null, never zero bounds, so they can't be
 * mistaken for an outline at the origin.
 *
 * Takes glyphs in glyph id order: an array, whose indexes are the ids, or
 * a glyf table read from a font. Bounds are rounded to whole units, as the
 * glyf table stores them.
 */
export function computeGlyfBounds(
  glyphs: readonly Glyf[] | GlyfTable,
): (GlyphBounds | null)[] {
  const glyf = asGlyfTable(glyphs)
  const bounds = new Array<GlyphBounds | null>(glyf.numGlyphs)
  for (let id = 0; id < glyf.numGlyphs; ++id) {
    bounds[id] = pointBounds(flattenComposite(glyf, id).points)
  }
  return bounds
}

function pointBounds(
  points: readonly { x: number; y: number }[],
): GlyphBounds | null {
  if (points.length === 0) return null

  let xMin = Infinity
  let yMin = Infinity
  let xMax = -Infinity
  let yMax = -Infinity
  for (const { x, y } of points) {
    if (x < xMin) xMin = x
    if (x > xMax) xMax = x
    if (y < yMin) yMin = y
    if (y > yMax) yMax = y
  }

  return {
    xMin: round(xMin),
    yMin: round(yMin),
    xMax: round(xMax),
    yMax: round(yMax),
  }
}

// Halves round up, as fontTools rounds
function round(n: number) {
  return Math.floor(n + 0.5)
}
