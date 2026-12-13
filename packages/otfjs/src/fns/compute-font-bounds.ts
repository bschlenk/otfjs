import type { GlyphBounds } from '../types.js'

/**
 * The bounds of every glyph together, for the head table's `xMin`,
 * `yMin`, `xMax` and `yMax`. Takes each glyph's bounds, as
 * `computeGlyfBounds` returns them or as CFF outlines have them, with null
 * for glyphs without an outline. All zeros if no glyph has one.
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
