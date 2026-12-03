import type { FontHandle } from '../font-handle.js'
import { type ColorRecord, CpalTableReader } from '../tables/cpal.js'
import type { RGBA } from '../types.js'

/**
 * The font's color palettes from its CPAL table, with alpha from 0 to 1.
 * Empty if the font has no CPAL table. Computed once per font.
 */
export function getPalettes(font: FontHandle): RGBA[][] {
  return font.derive(computePalettes)
}

function computePalettes(font: FontHandle): RGBA[][] {
  const cpal = font.readTableOrNull(CpalTableReader)
  if (!cpal) return []

  return cpal.colorRecordIndices.map((start) =>
    cpal.colorRecords.slice(start, start + cpal.numPaletteEntries).map(toRgba),
  )
}

function toRgba({ r, g, b, a }: ColorRecord): RGBA {
  return { r, g, b, a: a / 255 }
}
