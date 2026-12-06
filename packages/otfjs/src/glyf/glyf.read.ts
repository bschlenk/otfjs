// Reading a single glyph from the glyf table.
// https://learn.microsoft.com/en-us/typography/opentype/spec/glyf

import type { Reader } from '@otfjs/buffer'

import { readGlyf as readStoredGlyf } from '../tables/glyf.gen.js'
import type { Glyf } from '../types.js'
import { emptyGlyf } from './glyf.utils.js'

/**
 * This reader is a special case, where the `view` is expected to already
 * incorporate the offset into the glyph table to the desired glyph. The glyph
 * offset can be determined by reading the `loca` table. The glyph length can be
 * determined by looking at glyphIndex + 1.
 */
export function readGlyf(view: Reader): Glyf {
  // Glyphs with no outline and no instructions take no bytes
  if (view.length === 0) return emptyGlyf()
  return readStoredGlyf(view)
}
