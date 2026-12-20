import { PlatformId } from '../enums.js'
import type {
  CmapSubtable4,
  CmapSubtable12,
  CmapTable,
  EncodingRecord,
  SequentialMapGroup,
} from '../tables/cmap.js'
import { assert } from '../utils/utils.js'

// Format 4 ends with a segment for 0xFFFF, which isn't a character
const LAST_BMP = 0xfffe
const MAX_CODE_POINT = 0x10ffff
// startCode, endCode, idDelta and idRangeOffset, 2 bytes each
const SEGMENT_BYTES = 8

/** Code points `first` to `last`, by index, and how they're mapped. */
interface Segment {
  first: number
  last: number
  /** Whether the glyph ids are listed in `glyphIdArray`, not by a delta */
  listed: boolean
}

/**
 * The cmap table for a mapping from code points to glyph ids. Several
 * code points can map to the same glyph. Code points mapped to glyph 0
 * (`.notdef`) are left out, since that's what unmapped ones give.
 *
 * Code points up to U+FFFF go in a format 4 subtable, which every font
 * should have. If there are any above that, a format 12 subtable holds
 * all of them. Each is listed for both the Unicode and Windows platforms,
 * pointing to the same subtable, as fontmake writes them.
 */
export function compileCmap(mapping: ReadonlyMap<number, number>): CmapTable {
  const codePoints: number[] = []
  for (const [codePoint, glyphId] of mapping) {
    assert(
      Number.isInteger(codePoint) &&
        codePoint >= 0 &&
        codePoint <= MAX_CODE_POINT &&
        codePoint !== 0xffff,
      `Can't map code point ${codePoint}`,
    )
    assert(
      Number.isInteger(glyphId) && glyphId >= 0 && glyphId <= 0xffff,
      `Can't map code point ${codePoint} to glyph ${glyphId}`,
    )
    if (glyphId !== 0) codePoints.push(codePoint)
  }
  codePoints.sort((a, b) => a - b)

  const bmp = codePoints.filter((c) => c <= LAST_BMP)
  const format4 = createFormat4(bmp, mapping)
  const encodingRecords: EncodingRecord[] = [
    { platformId: PlatformId.Unicode, encodingId: 3, subtable: format4 },
  ]

  if (bmp.length < codePoints.length) {
    const format12 = createFormat12(codePoints, mapping)
    encodingRecords.push(
      { platformId: PlatformId.Unicode, encodingId: 4, subtable: format12 },
      { platformId: PlatformId.Windows, encodingId: 1, subtable: format4 },
      { platformId: PlatformId.Windows, encodingId: 10, subtable: format12 },
    )
  } else {
    encodingRecords.push({
      platformId: PlatformId.Windows,
      encodingId: 1,
      subtable: format4,
    })
  }

  return { version: 0, encodingRecords }
}

/**
 * Chooses the segments that make the subtable smallest. A segment costs 8
 * bytes. One whose glyph ids go up by one with its code points needs only
 * a delta; any other lists its glyph ids in `glyphIdArray`, 2 bytes each,
 * and can bridge a gap between code points with zeros, which is cheaper
 * than a new segment for gaps up to 3.
 */
function createFormat4(
  codePoints: readonly number[],
  mapping: ReadonlyMap<number, number>,
): CmapSubtable4 {
  const glyphIds = codePoints.map((c) => mapping.get(c)!)
  const segments = chooseSegments(codePoints, glyphIds)

  // The required last segment maps 0xFFFF to glyph 0
  const segCount = segments.length + 1
  const startCodes: number[] = []
  const endCodes: number[] = []
  const idDeltas: number[] = []
  const idRangeOffsets: number[] = []
  const glyphIdArray: number[] = []

  for (let s = 0; s < segments.length; ++s) {
    const { first, last, listed } = segments[s]
    const start = codePoints[first]
    const end = codePoints[last]
    startCodes.push(start)
    endCodes.push(end)

    if (listed) {
      // A byte offset from this segment's entry in idRangeOffsets to its
      // first glyph id in glyphIdArray, which follows idRangeOffsets
      idDeltas.push(0)
      idRangeOffsets.push(2 * (segCount - s + glyphIdArray.length))
      for (let i = first; i <= last; ++i) {
        glyphIdArray.push(glyphIds[i])
        const gap = i < last ? codePoints[i + 1] - codePoints[i] - 1 : 0
        for (let g = 0; g < gap; ++g) glyphIdArray.push(0)
      }
    } else {
      idDeltas.push(toInt16(glyphIds[first] - start))
      idRangeOffsets.push(0)
    }
  }

  startCodes.push(0xffff)
  endCodes.push(0xffff)
  // 0xFFFF + 1 wraps to glyph 0
  idDeltas.push(1)
  idRangeOffsets.push(0)

  return {
    format: 4,
    language: 0,
    endCodes,
    startCodes,
    idDeltas,
    idRangeOffsets,
    glyphIdArray,
  }
}

function createFormat12(
  codePoints: readonly number[],
  mapping: ReadonlyMap<number, number>,
): CmapSubtable12 {
  const groups: SequentialMapGroup[] = []
  let group: SequentialMapGroup | undefined
  for (const c of codePoints) {
    const glyphId = mapping.get(c)!
    if (
      group &&
      c === group.endCharCode + 1 &&
      glyphId === group.startGlyphId + (c - group.startCharCode)
    ) {
      group.endCharCode = c
    } else {
      group = { startCharCode: c, endCharCode: c, startGlyphId: glyphId }
      groups.push(group)
    }
  }
  return { format: 12, language: 0, groups }
}

/**
 * The smallest segments for sorted code points and their glyph ids, by
 * dynamic programming over the code points. After code point `i`, the
 * last segment either lists its glyph ids or uses a delta, and each keeps
 * the cheapest way to get there. Code points are given by index.
 */
function chooseSegments(
  codePoints: readonly number[],
  glyphIds: readonly number[],
): Segment[] {
  const n = codePoints.length
  if (n === 0) return []

  // For segments ending at code point i that list their glyph ids, and
  // ones that use a delta: the bytes up to i, where the segment starts,
  // and whether the segment before it lists its glyph ids
  const listedCost = new Int32Array(n)
  const deltaCost = new Int32Array(n)
  const listedFirst = new Int32Array(n)
  const deltaFirst = new Int32Array(n)
  const listedPrev = new Uint8Array(n)
  const deltaPrev = new Uint8Array(n)

  listedCost[0] = SEGMENT_BYTES + 2
  deltaCost[0] = SEGMENT_BYTES

  for (let i = 1; i < n; ++i) {
    const gap = codePoints[i] - codePoints[i - 1] - 1
    const best = Math.min(listedCost[i - 1], deltaCost[i - 1])
    const bestListed = listedCost[i - 1] <= deltaCost[i - 1] ? 1 : 0

    // Extend a listed segment over the gap, or start a new one
    const extend = listedCost[i - 1] + 2 * gap + 2
    const start = best + SEGMENT_BYTES + 2
    if (extend <= start) {
      listedCost[i] = extend
      listedFirst[i] = listedFirst[i - 1]
      listedPrev[i] = listedPrev[i - 1]
    } else {
      listedCost[i] = start
      listedFirst[i] = i
      listedPrev[i] = bestListed
    }

    // Extend a delta segment if the glyph ids follow on, or start a new one
    const follows = gap === 0 && glyphIds[i] === glyphIds[i - 1] + 1
    if (follows && deltaCost[i - 1] <= best + SEGMENT_BYTES) {
      deltaCost[i] = deltaCost[i - 1]
      deltaFirst[i] = deltaFirst[i - 1]
      deltaPrev[i] = deltaPrev[i - 1]
    } else {
      deltaCost[i] = best + SEGMENT_BYTES
      deltaFirst[i] = i
      deltaPrev[i] = bestListed
    }
  }

  // Walk back from the cheapest last segment
  const segments: Segment[] = []
  let last = n - 1
  let listed = listedCost[last] <= deltaCost[last]
  while (last >= 0) {
    const first = listed ? listedFirst[last] : deltaFirst[last]
    segments.push({ first, last, listed })
    listed = (listed ? listedPrev[last] : deltaPrev[last]) === 1
    last = first - 1
  }
  return segments.reverse()
}

// idDelta is added modulo 65536, so store it in the signed field's range
function toInt16(n: number) {
  return ((n + 0x8000) & 0xffff) - 0x8000
}
