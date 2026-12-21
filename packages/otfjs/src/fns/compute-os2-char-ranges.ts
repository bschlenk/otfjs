import { UNICODE_RANGE_BLOCKS } from '../os2/unicode-ranges.js'
import type { OS2Table } from '../tables/os-2.js'
import { lowerBound } from '../utils/binary-search.js'

/** The OS/2 fields that depend on which code points the font maps. */
export type OS2CharRanges = Pick<
  OS2Table,
  | 'usFirstCharIndex'
  | 'usLastCharIndex'
  | 'ulUnicodeRange1'
  | 'ulUnicodeRange2'
  | 'ulUnicodeRange3'
  | 'ulUnicodeRange4'
>

/** Set for any code point above U+FFFF, as well as for its own block. */
const NON_PLANE_0_BIT = 57

/**
 * The OS/2 fields found from the code points the font maps: the first and
 * last, capped at U+FFFF as the fields require, and the Unicode range
 * bits, one for each of the spec's blocks with at least one of them.
 */
export function computeOS2CharRanges(
  codePoints: Iterable<number>,
): OS2CharRanges {
  const { starts, bits } = unicodeBlocks()
  const ranges = [0, 0, 0, 0]
  let first = Infinity
  let last = -Infinity

  for (const c of codePoints) {
    if (c < first) first = c
    if (c > last) last = c

    // The block that starts last at or before c
    const bit = bits[lowerBound(starts, c + 1, (start) => start) - 1]
    if (bit >= 0) setBit(ranges, bit)
    if (c > 0xffff) setBit(ranges, NON_PLANE_0_BIT)
  }

  const none = first === Infinity
  return {
    usFirstCharIndex: none ? 0 : Math.min(first, 0xffff),
    usLastCharIndex: none ? 0 : Math.min(last, 0xffff),
    ulUnicodeRange1: ranges[0] >>> 0,
    ulUnicodeRange2: ranges[1] >>> 0,
    ulUnicodeRange3: ranges[2] >>> 0,
    ulUnicodeRange4: ranges[3] >>> 0,
  }
}

/** Each block's start and bit, from the distances the table stores. */
function unicodeBlocks() {
  const starts: number[] = []
  const bits: number[] = []
  let start = 0
  for (let i = 0; i < UNICODE_RANGE_BLOCKS.length; i += 2) {
    start += UNICODE_RANGE_BLOCKS[i]
    starts.push(start)
    bits.push(UNICODE_RANGE_BLOCKS[i + 1])
  }
  return { starts, bits }
}

function setBit(ranges: number[], bit: number) {
  ranges[bit >> 5] |= 1 << (bit & 31)
}
