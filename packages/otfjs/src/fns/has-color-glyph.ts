import { getColrIndex } from '../colr/colr-index.js'
import type { FontHandle } from '../font-handle.js'

/**
 * Whether the font's COLR table has a color glyph for `glyphId`, without
 * building its tree like `getColorGlyph` does.
 */
export function hasColorGlyph(font: FontHandle, glyphId: number): boolean {
  const index = getColrIndex(font)
  return !!index && (index.paints.has(glyphId) || index.layers.has(glyphId))
}
