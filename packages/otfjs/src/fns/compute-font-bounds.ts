import type { GlyphBounds } from '../types.js'

/**
 * The bounds of every glyph together, for the head table's `xMin`,
 * `yMin`, `xMax` and `yMax`. Takes each glyph's bounds as
 * `computeGlyfBounds` returns them. Glyphs without an outline must have
 * null bounds, not zeros, which would count as a point at the origin.
 * All zeros if no glyph has an outline.
 */
export function computeFontBounds(
  bounds: Iterable<GlyphBounds | null>,
): GlyphBounds {
  let xMin = Infinity
  let yMin = Infinity
  let xMax = -Infinity
  let yMax = -Infinity
  for (const b of bounds) {
    if (!b) continue
    if (b.xMin < xMin) xMin = b.xMin
    if (b.yMin < yMin) yMin = b.yMin
    if (b.xMax > xMax) xMax = b.xMax
    if (b.yMax > yMax) yMax = b.yMax
  }

  if (xMin === Infinity) return { xMin: 0, yMin: 0, xMax: 0, yMax: 0 }
  return { xMin, yMin, xMax, yMax }
}
