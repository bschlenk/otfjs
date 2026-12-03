import type { ColorRecord, CpalTable } from '../tables/cpal.js'
import type { RGBA } from '../types.js'

/**
 * The colors of palette `index` in a CPAL table, with alpha from 0 to 1.
 * The number of palettes is `cpal.colorRecordIndices.length`.
 */
export function getPalette(cpal: CpalTable, index: number): RGBA[] {
  const start = cpal.colorRecordIndices[index]
  return cpal.colorRecords
    .slice(start, start + cpal.numPaletteEntries)
    .map(toRgba)
}

function toRgba({ r, g, b, a }: ColorRecord): RGBA {
  return { r, g, b, a: a / 255 }
}
