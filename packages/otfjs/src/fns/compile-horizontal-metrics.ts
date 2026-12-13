import type { HheaTable } from '../tables/hhea.js'
import type { HmtxTable } from '../tables/hmtx.js'
import type { GlyphBounds } from '../types.js'
import { assert } from '../utils/utils.js'

/** The hhea fields that depend on the glyphs' advances and bounds. */
export type HorizontalHeaderMetrics = Pick<
  HheaTable,
  | 'numberOfHMetrics'
  | 'advanceWidthMax'
  | 'minLeftSideBearing'
  | 'minRightSideBearing'
  | 'xMaxExtent'
>

export interface CompiledHorizontalMetrics {
  hmtx: HmtxTable
  /** The fields of the hhea table that must match `hmtx`. */
  hhea: HorizontalHeaderMetrics
}

/**
 * The hmtx table for glyphs with these advance widths and bounds, and the
 * hhea fields that go with it. Each glyph's left side bearing is its
 * `xMin`, which is what fonts with `head.flags.leftSidebearingAtX0` set
 * (nearly all) require. Advances repeated at the end are stored once, as
 * the hmtx table allows.
 *
 * Takes each glyph's bounds as `computeGlyfBounds` returns them, with
 * null for glyphs without an outline; those don't count toward the
 * hhea side bearings and extent.
 */
export function compileHorizontalMetrics(
  advanceWidths: readonly number[],
  bounds: readonly (GlyphBounds | null)[],
): CompiledHorizontalMetrics {
  assert(
    advanceWidths.length === bounds.length,
    `There are ${advanceWidths.length} advance widths for ${bounds.length} glyphs`,
  )

  let numberOfHMetrics = advanceWidths.length
  while (
    numberOfHMetrics > 1 &&
    advanceWidths[numberOfHMetrics - 1] === advanceWidths[numberOfHMetrics - 2]
  ) {
    --numberOfHMetrics
  }

  const hmtx: HmtxTable = { longHorMetrics: [], leftSideBearings: [] }
  const hhea: HorizontalHeaderMetrics = {
    numberOfHMetrics,
    advanceWidthMax: 0,
    minLeftSideBearing: 0,
    minRightSideBearing: 0,
    xMaxExtent: 0,
  }

  let measured = false
  for (let id = 0; id < advanceWidths.length; ++id) {
    const advanceWidth = advanceWidths[id]
    const b = bounds[id]
    const leftSideBearing = b ? b.xMin : 0

    if (id < numberOfHMetrics) {
      hmtx.longHorMetrics.push({ advanceWidth, leftSideBearing })
    } else {
      hmtx.leftSideBearings.push(leftSideBearing)
    }

    hhea.advanceWidthMax = Math.max(hhea.advanceWidthMax, advanceWidth)
    if (!b) continue

    // With the left side bearing at xMin, the extent is xMax
    const rightSideBearing = advanceWidth - b.xMax
    if (measured) {
      hhea.minLeftSideBearing = Math.min(hhea.minLeftSideBearing, b.xMin)
      hhea.minRightSideBearing = Math.min(
        hhea.minRightSideBearing,
        rightSideBearing,
      )
      hhea.xMaxExtent = Math.max(hhea.xMaxExtent, b.xMax)
    } else {
      hhea.minLeftSideBearing = b.xMin
      hhea.minRightSideBearing = rightSideBearing
      hhea.xMaxExtent = b.xMax
      measured = true
    }
  }

  return { hmtx, hhea }
}
