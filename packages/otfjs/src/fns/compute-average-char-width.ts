import { roundToUnit } from '../utils/math.js'

/**
 * OS/2's `xAvgCharWidth`: the average of the glyphs' advance widths,
 * leaving out zero ones, as the spec says from OS/2 version 3 on. Halves
 * round up. 0 if every advance is zero.
 */
export function computeAverageCharWidth(
  advanceWidths: Iterable<number>,
): number {
  let total = 0
  let count = 0
  for (const width of advanceWidths) {
    if (width <= 0) continue
    total += width
    ++count
  }
  return count === 0 ? 0 : roundToUnit(total / count)
}
