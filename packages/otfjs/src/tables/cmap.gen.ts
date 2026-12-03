// This file is auto-generated from src/tables/schema/cmap.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

import type { PlatformId } from '../enums.js'

export interface CmapTable {
  version: number
  encodingRecords: EncodingRecord[]
}

export function readCmapTable(r_: Reader): CmapTable {
  const version = r_.u16()
  const numTables = r_.u16()
  const encodingRecords = r_.array(numTables, readEncodingRecord)

  return {
    version,
    encodingRecords,
  }
}

export function writeCmapTable(d_: CmapTable): Uint8Array {
  const w_ = new Writer()
  w_.table(() => {
    w_.u16(d_.version)
    w_.u16(d_.encodingRecords.length)
    for (const item of d_.encodingRecords) {
      writeEncodingRecord(w_, item)
    }
  })
  return w_.toBuffer()
}

export interface EncodingRecord {
  platformId: PlatformId
  encodingId: number
  subtable: CmapSubtable
}

export function readEncodingRecord(r_: Reader): EncodingRecord {
  const platformId = r_.u16()
  const encodingId = r_.u16()
  const subtableOffset = r_.u32()
  const subtable = r_.follow(subtableOffset, readCmapSubtable)

  return {
    platformId,
    encodingId,
    subtable,
  }
}

export function writeEncodingRecord(w_: Writer, d_: EncodingRecord): void {
  w_.u16(d_.platformId)
  w_.u16(d_.encodingId)
  w_.offset32(() => writeCmapSubtable(w_, d_.subtable), d_.subtable)
}

export interface CmapSubtable0 {
  format: 0
  language: number
  glyphIdArray: number[]
}

export interface CmapSubtable2 {
  format: 2
  language: number
  data: Uint8Array
}

export interface CmapSubtable4 {
  format: 4
  language: number
  endCodes: number[]
  startCodes: number[]
  idDeltas: number[]
  idRangeOffsets: number[]
  glyphIdArray: number[]
}

export interface CmapSubtable6 {
  format: 6
  language: number
  firstCode: number
  glyphIdArray: number[]
}

export interface CmapSubtable8 {
  format: 8
  language: number
  data: Uint8Array
}

export interface CmapSubtable10 {
  format: 10
  language: number
  startCharCode: number
  glyphIdArray: number[]
}

export interface CmapSubtable12 {
  format: 12
  language: number
  groups: SequentialMapGroup[]
}

export interface CmapSubtable13 {
  format: 13
  language: number
  groups: ConstantMapGroup[]
}

export interface CmapSubtable14 {
  format: 14
  varSelectorRecords: VariationSelectorRecord[]
}

export type CmapSubtable =
  | CmapSubtable0
  | CmapSubtable2
  | CmapSubtable4
  | CmapSubtable6
  | CmapSubtable8
  | CmapSubtable10
  | CmapSubtable12
  | CmapSubtable13
  | CmapSubtable14

export function readCmapSubtable(r_: Reader): CmapSubtable {
  const format = r_.u16()
  switch (format) {
    case 0: {
      r_.skip(2)
      const language = r_.u16()
      const glyphIdArray = r_.array(256, (r_) => r_.u8())
      return {
        format,
        language,
        glyphIdArray,
      }
    }
    case 2: {
      const length = r_.u16()
      const language = r_.u16()
      const data = r_.u8Array(length - 6)
      return {
        format,
        language,
        data,
      }
    }
    case 4: {
      const length = r_.u16()
      const language = r_.u16()
      const segCountX2 = r_.u16()
      r_.skip(2)
      r_.skip(2)
      r_.skip(2)
      const endCodes = r_.array(segCountX2 / 2, (r_) => r_.u16())
      r_.skip(2)
      const startCodes = r_.array(segCountX2 / 2, (r_) => r_.u16())
      const idDeltas = r_.array(segCountX2 / 2, (r_) => r_.i16())
      const idRangeOffsets = r_.array(segCountX2 / 2, (r_) => r_.u16())
      const glyphIdArray = r_.array((length - 16 - segCountX2 * 4) / 2, (r_) =>
        r_.u16(),
      )
      return {
        format,
        language,
        endCodes,
        startCodes,
        idDeltas,
        idRangeOffsets,
        glyphIdArray,
      }
    }
    case 6: {
      r_.skip(2)
      const language = r_.u16()
      const firstCode = r_.u16()
      const entryCount = r_.u16()
      const glyphIdArray = r_.array(entryCount, (r_) => r_.u16())
      return {
        format,
        language,
        firstCode,
        glyphIdArray,
      }
    }
    case 8: {
      r_.skip(2)
      const length = r_.u32()
      const language = r_.u32()
      const data = r_.u8Array(length - 12)
      return {
        format,
        language,
        data,
      }
    }
    case 10: {
      r_.skip(2)
      r_.skip(4)
      const language = r_.u32()
      const startCharCode = r_.u32()
      const numChars = r_.u32()
      const glyphIdArray = r_.array(numChars, (r_) => r_.u16())
      return {
        format,
        language,
        startCharCode,
        glyphIdArray,
      }
    }
    case 12: {
      r_.skip(2)
      r_.skip(4)
      const language = r_.u32()
      const numGroups = r_.u32()
      const groups = r_.array(numGroups, readSequentialMapGroup)
      return {
        format,
        language,
        groups,
      }
    }
    case 13: {
      r_.skip(2)
      r_.skip(4)
      const language = r_.u32()
      const numGroups = r_.u32()
      const groups = r_.array(numGroups, readConstantMapGroup)
      return {
        format,
        language,
        groups,
      }
    }
    case 14: {
      r_.skip(4)
      const numVarSelectorRecords = r_.u32()
      const varSelectorRecords = r_.array(
        numVarSelectorRecords,
        readVariationSelectorRecord,
      )
      return {
        format,
        varSelectorRecords,
      }
    }
    default:
      throw new Error(`Unknown CmapSubtable format: ${format}`)
  }
}

export function writeCmapSubtable(w_: Writer, d_: CmapSubtable): void {
  switch (d_.format) {
    case 0: {
      const start_ = w_.offset
      w_.u16(d_.format)
      w_.skip(2)
      w_.u16(d_.language)
      w_.array('u8', d_.glyphIdArray)
      const length_ = w_.offset - start_
      w_.at(start_ + 2, () => w_.u16(length_))
      return
    }
    case 2: {
      const start_ = w_.offset
      w_.u16(d_.format)
      w_.skip(2)
      w_.u16(d_.language)
      w_.buffer(d_.data)
      const length_ = w_.offset - start_
      w_.at(start_ + 2, () => w_.u16(length_))
      return
    }
    case 4: {
      const start_ = w_.offset
      w_.u16(d_.format)
      w_.skip(2)
      w_.u16(d_.language)
      w_.u16(d_.endCodes.length * 2)
      w_.u16(2 * 2 ** Math.floor(Math.log2(d_.endCodes.length)))
      w_.u16(Math.floor(Math.log2(d_.endCodes.length)))
      w_.u16(
        d_.endCodes.length * 2 -
          2 * 2 ** Math.floor(Math.log2(d_.endCodes.length)),
      )
      w_.array('u16', d_.endCodes)
      w_.skip(2)
      w_.array('u16', d_.startCodes)
      w_.array('i16', d_.idDeltas)
      w_.array('u16', d_.idRangeOffsets)
      w_.array('u16', d_.glyphIdArray)
      const length_ = w_.offset - start_
      w_.at(start_ + 2, () => w_.u16(length_))
      return
    }
    case 6: {
      const start_ = w_.offset
      w_.u16(d_.format)
      w_.skip(2)
      w_.u16(d_.language)
      w_.u16(d_.firstCode)
      w_.u16(d_.glyphIdArray.length)
      w_.array('u16', d_.glyphIdArray)
      const length_ = w_.offset - start_
      w_.at(start_ + 2, () => w_.u16(length_))
      return
    }
    case 8: {
      const start_ = w_.offset
      w_.u16(d_.format)
      w_.skip(2)
      w_.skip(4)
      w_.u32(d_.language)
      w_.buffer(d_.data)
      const length_ = w_.offset - start_
      w_.at(start_ + 4, () => w_.u32(length_))
      return
    }
    case 10: {
      const start_ = w_.offset
      w_.u16(d_.format)
      w_.skip(2)
      w_.skip(4)
      w_.u32(d_.language)
      w_.u32(d_.startCharCode)
      w_.u32(d_.glyphIdArray.length)
      w_.array('u16', d_.glyphIdArray)
      const length_ = w_.offset - start_
      w_.at(start_ + 4, () => w_.u32(length_))
      return
    }
    case 12: {
      const start_ = w_.offset
      w_.u16(d_.format)
      w_.skip(2)
      w_.skip(4)
      w_.u32(d_.language)
      w_.u32(d_.groups.length)
      for (const item of d_.groups) {
        writeSequentialMapGroup(w_, item)
      }
      const length_ = w_.offset - start_
      w_.at(start_ + 4, () => w_.u32(length_))
      return
    }
    case 13: {
      const start_ = w_.offset
      w_.u16(d_.format)
      w_.skip(2)
      w_.skip(4)
      w_.u32(d_.language)
      w_.u32(d_.groups.length)
      for (const item of d_.groups) {
        writeConstantMapGroup(w_, item)
      }
      const length_ = w_.offset - start_
      w_.at(start_ + 4, () => w_.u32(length_))
      return
    }
    case 14: {
      const start_ = w_.offset
      w_.table(() => {
        w_.u16(d_.format)
        w_.skip(4)
        w_.u32(d_.varSelectorRecords.length)
        for (const item of d_.varSelectorRecords) {
          writeVariationSelectorRecord(w_, item)
        }
      })
      const length_ = w_.offset - start_
      w_.at(start_ + 2, () => w_.u32(length_))
      return
    }
    default:
      throw new Error(`Unknown CmapSubtable format`)
  }
}

export interface SequentialMapGroup {
  startCharCode: number
  endCharCode: number
  /** The glyph for `startCharCode`; the rest of the range follows on */
  startGlyphId: number
}

export function readSequentialMapGroup(r_: Reader): SequentialMapGroup {
  const startCharCode = r_.u32()
  const endCharCode = r_.u32()
  const startGlyphId = r_.u32()

  return {
    startCharCode,
    endCharCode,
    startGlyphId,
  }
}

export function writeSequentialMapGroup(
  w_: Writer,
  d_: SequentialMapGroup,
): void {
  w_.u32(d_.startCharCode)
  w_.u32(d_.endCharCode)
  w_.u32(d_.startGlyphId)
}

export interface ConstantMapGroup {
  startCharCode: number
  endCharCode: number
  /** The glyph for every character in the range */
  glyphId: number
}

export function readConstantMapGroup(r_: Reader): ConstantMapGroup {
  const startCharCode = r_.u32()
  const endCharCode = r_.u32()
  const glyphId = r_.u32()

  return {
    startCharCode,
    endCharCode,
    glyphId,
  }
}

export function writeConstantMapGroup(w_: Writer, d_: ConstantMapGroup): void {
  w_.u32(d_.startCharCode)
  w_.u32(d_.endCharCode)
  w_.u32(d_.glyphId)
}

export interface VariationSelectorRecord {
  varSelector: number
  /** Base characters whose sequence with `varSelector` uses the same glyph as the character alone */
  defaultUVS: UnicodeRange[] | null
  /** Base characters whose sequence with `varSelector` uses its own glyph */
  nonDefaultUVS: UVSMapping[] | null
}

export function readVariationSelectorRecord(
  r_: Reader,
): VariationSelectorRecord {
  const varSelector = r_.u24()
  const defaultUVSOffset = r_.u32()
  const nonDefaultUVSOffset = r_.u32()
  const defaultUVS =
    defaultUVSOffset ?
      ((r_: Reader) => r_.array(r_.u32(), readUnicodeRange))(
        r_.subtable(defaultUVSOffset),
      )
    : null
  const nonDefaultUVS =
    nonDefaultUVSOffset ?
      ((r_: Reader) => r_.array(r_.u32(), readUVSMapping))(
        r_.subtable(nonDefaultUVSOffset),
      )
    : null

  return {
    varSelector,
    defaultUVS,
    nonDefaultUVS,
  }
}

export function writeVariationSelectorRecord(
  w_: Writer,
  d_: VariationSelectorRecord,
): void {
  w_.u24(d_.varSelector)
  if (d_.defaultUVS === null) {
    w_.u32(0)
  } else {
    const defaultUVS = d_.defaultUVS
    w_.offset32(() => {
      w_.u32(defaultUVS.length)
      for (const item of defaultUVS) {
        writeUnicodeRange(w_, item)
      }
    })
  }
  if (d_.nonDefaultUVS === null) {
    w_.u32(0)
  } else {
    const nonDefaultUVS = d_.nonDefaultUVS
    w_.offset32(() => {
      w_.u32(nonDefaultUVS.length)
      for (const item of nonDefaultUVS) {
        writeUVSMapping(w_, item)
      }
    })
  }
}

export interface UnicodeRange {
  startUnicodeValue: number
  /** How many code points follow `startUnicodeValue` in the range */
  additionalCount: number
}

export function readUnicodeRange(r_: Reader): UnicodeRange {
  const startUnicodeValue = r_.u24()
  const additionalCount = r_.u8()

  return {
    startUnicodeValue,
    additionalCount,
  }
}

export function writeUnicodeRange(w_: Writer, d_: UnicodeRange): void {
  w_.u24(d_.startUnicodeValue)
  w_.u8(d_.additionalCount)
}

export interface UVSMapping {
  unicodeValue: number
  glyphId: number
}

export function readUVSMapping(r_: Reader): UVSMapping {
  const unicodeValue = r_.u24()
  const glyphId = r_.u16()

  return {
    unicodeValue,
    glyphId,
  }
}

export function writeUVSMapping(w_: Writer, d_: UVSMapping): void {
  w_.u24(d_.unicodeValue)
  w_.u16(d_.glyphId)
}
