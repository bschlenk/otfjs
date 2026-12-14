import type { FontHandle } from '../font-handle.js'
import { flattenComposite } from '../glyf/glyf.composite.js'
import { GlyfTableReader } from '../tables/glyf.js'
import type { GlyfSimple } from '../types.js'

/**
 * A glyph from the glyf table as a simple glyph. Composite glyphs have
 * their components transformed and merged into one list of points, in
 * component order, which is the list their instructions run on.
 *
 * Simple glyphs are returned as the glyf table caches them, and merged
 * composites are built from those, sharing nothing but unchanged arrays.
 * Copy before editing either.
 */
export function flattenGlyf(font: FontHandle, id: number): GlyfSimple {
  return flattenComposite(font.readTable(GlyfTableReader), id)
}
