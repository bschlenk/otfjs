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
 * Takes each glyph's bounds as `computeGlyfBounds` returns them. Glyphs
 * without an outline must have null bounds, not zeros, which would count
 * as a point at the origin: they don't count toward the hhea side
 * bearings and extent.
 */
export function compileHorizontalMetrics(
  advanceWidths: readonly number[],
  bounds: readonly (GlyphBounds | null)[],
): CompiledHorizontalMetrics {
  assert(
    advanceWidths.length === bounds.length,
    `There are ${advanceWidths.length} advance widths for ${bounds.length} glyphs`,
  )

  // hmtx stores an advance for the first `numberOfHMetrics` glyphs, and
  // only a left side bearing for the rest, which all take the last
  // advance. So advances repeated at the end are stored once.
  let numberOfHMetrics = advanceWidths.length
  while (
    numberOfHMetrics > 1 &&
    advanceWidths[numberOfHMetrics - 1] === advanceWidths[numberOfHMetrics - 2]
  ) {
    --numberOfHMetrics
  }

  const hmtx: HmtxTable = { longHorMetrics: [], leftSideBearings: [] }
  let advanceWidthMax = 0
  let minLeftSideBearing = Infinity
  let minRightSideBearing = Infinity
  let xMaxExtent = -Infinity

  for (let id = 0; id < advanceWidths.length; ++id) {
    const advanceWidth = advanceWidths[id]
    const b = bounds[id]
    const leftSideBearing = b ? b.xMin : 0

    if (id < numberOfHMetrics) {
      hmtx.longHorMetrics.push({ advanceWidth, leftSideBearing })
    } else {
      hmtx.leftSideBearings.push(leftSideBearing)
    }

    advanceWidthMax = Math.max(advanceWidthMax, advanceWidth)
    if (!b) continue

    // With the left side bearing at xMin, the extent is xMax
    minLeftSideBearing = Math.min(minLeftSideBearing, b.xMin)
    minRightSideBearing = Math.min(minRightSideBearing, advanceWidth - b.xMax)
    xMaxExtent = Math.max(xMaxExtent, b.xMax)
  }

  // Without any outlines, the side bearings and extent are 0
  const hasOutlines = xMaxExtent !== -Infinity
  const hhea: HorizontalHeaderMetrics = {
    numberOfHMetrics,
    advanceWidthMax,
    minLeftSideBearing: hasOutlines ? minLeftSideBearing : 0,
    minRightSideBearing: hasOutlines ? minRightSideBearing : 0,
    xMaxExtent: hasOutlines ? xMaxExtent : 0,
  }

  return { hmtx, hhea }
}
