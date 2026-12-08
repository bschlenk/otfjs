import type { FontHandle } from '../font-handle.js'
import {
  type BaseGlyph,
  type ColrTable,
  ColrTableReader,
  type Paint,
} from '../tables/colr.js'

/** A font's COLR table, with its base glyphs indexed by glyph id. */
export interface ColrIndex {
  colr: ColrTable
  /** Version 1 base glyphs' paints. */
  paints: Map<number, Paint>
  /** Version 0 base glyphs' layers. */
  layers: Map<number, BaseGlyph>
}

/** The font's COLR table, indexed. Null without one. Computed once per font. */
export function getColrIndex(font: FontHandle): ColrIndex | null {
  return font.derive(computeColrIndex)
}

function computeColrIndex(font: FontHandle): ColrIndex | null {
  const colr = font.readTableOrNull(ColrTableReader)
  if (!colr) return null

  const paints = new Map<number, Paint>()
  if (colr.version === 1) {
    for (const r of colr.baseGlyphList?.baseGlyphPaintRecords ?? []) {
      paints.set(r.glyphId, r.paint)
    }
  }

  const layers = new Map<number, BaseGlyph>()
  for (const r of colr.baseGlyphRecords ?? []) layers.set(r.glyphId, r)

  return { colr, paints, layers }
}
