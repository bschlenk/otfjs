// This file is auto-generated from src/tables/schema/cpal.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, Writer } from '@otfjs/buffer'

export class PaletteType {
  value: number

  constructor(value = 0) {
    this.value = value
  }

  get usableWithLightBackground(): boolean {
    return (this.value & 0x1) !== 0
  }

  set usableWithLightBackground(on: boolean) {
    this.value = (on ? this.value | 0x1 : this.value & ~0x1) >>> 0
  }

  get usableWithDarkBackground(): boolean {
    return (this.value & 0x2) !== 0
  }

  set usableWithDarkBackground(on: boolean) {
    this.value = (on ? this.value | 0x2 : this.value & ~0x2) >>> 0
  }

  toJSON() {
    return {
      value: this.value,
      usableWithLightBackground: this.usableWithLightBackground,
      usableWithDarkBackground: this.usableWithDarkBackground,
    }
  }
}

export function readPaletteType(r_: Reader): PaletteType {
  return new PaletteType(r_.u32())
}

export interface CpalTable0 {
  version: 0x0000
  /** Number of colors in each palette */
  numPaletteEntries: number
  /** The colors of every palette */
  colorRecords: ColorRecord[]
  colorRecordIndices: number[]
}

export interface CpalTable1 {
  version: 0x0001
  /** Number of colors in each palette */
  numPaletteEntries: number
  /** The colors of every palette */
  colorRecords: ColorRecord[]
  colorRecordIndices: number[]
  paletteTypes: PaletteType[] | null
  /** A name ID for each palette, or 0xFFFF for none */
  paletteLabels: number[] | null
  /** A name ID for each color in a palette, or 0xFFFF for none */
  paletteEntryLabels: number[] | null
}

export type CpalTable = CpalTable0 | CpalTable1

export function readCpalTable(r_: Reader): CpalTable {
  const version = r_.u16()
  switch (version) {
    case 0x0000: {
      const numPaletteEntries = r_.u16()
      const numPalettes = r_.u16()
      const numColorRecords = r_.u16()
      const colorRecordsOffset = r_.u32()
      const colorRecordIndices = r_.array(numPalettes, (r_) => r_.u16())
      const colorRecords = r_
        .subtable(colorRecordsOffset)
        .array(numColorRecords, readColorRecord)
      return {
        version,
        numPaletteEntries,
        colorRecords,
        colorRecordIndices,
      }
    }
    case 0x0001: {
      const numPaletteEntries = r_.u16()
      const numPalettes = r_.u16()
      const numColorRecords = r_.u16()
      const colorRecordsOffset = r_.u32()
      const colorRecordIndices = r_.array(numPalettes, (r_) => r_.u16())
      const paletteTypesOffset = r_.u32()
      const paletteLabelsOffset = r_.u32()
      const paletteEntryLabelsOffset = r_.u32()
      const colorRecords = r_
        .subtable(colorRecordsOffset)
        .array(numColorRecords, readColorRecord)
      const paletteTypes =
        paletteTypesOffset ?
          r_.subtable(paletteTypesOffset).array(numPalettes, readPaletteType)
        : null
      const paletteLabels =
        paletteLabelsOffset ?
          r_.subtable(paletteLabelsOffset).array(numPalettes, (r_) => r_.u16())
        : null
      const paletteEntryLabels =
        paletteEntryLabelsOffset ?
          r_
            .subtable(paletteEntryLabelsOffset)
            .array(numPaletteEntries, (r_) => r_.u16())
        : null
      return {
        version,
        numPaletteEntries,
        colorRecords,
        colorRecordIndices,
        paletteTypes,
        paletteLabels,
        paletteEntryLabels,
      }
    }
    default:
      throw new Error(
        `Unknown CpalTable version: 0x${version.toString(16).toUpperCase()}`,
      )
  }
}

export function writeCpalTable(d_: CpalTable): Uint8Array {
  switch (d_.version) {
    case 0x0000: {
      const w_ = new Writer()
      w_.table(() => {
        w_.u16(d_.version)
        w_.u16(d_.numPaletteEntries)
        w_.u16(d_.colorRecordIndices.length)
        w_.u16(d_.colorRecords.length)
        w_.offset32((w_) => {
          for (const item of d_.colorRecords) {
            writeColorRecord(w_, item)
          }
        })
        w_.array('u16', d_.colorRecordIndices)
      })
      return w_.toBuffer()
    }
    case 0x0001: {
      const w_ = new Writer()
      w_.table(() => {
        w_.u16(d_.version)
        w_.u16(d_.numPaletteEntries)
        w_.u16(d_.colorRecordIndices.length)
        w_.u16(d_.colorRecords.length)
        w_.offset32((w_) => {
          for (const item of d_.colorRecords) {
            writeColorRecord(w_, item)
          }
        })
        w_.array('u16', d_.colorRecordIndices)
        if (d_.paletteTypes === null) {
          w_.u32(0)
        } else {
          const paletteTypes = d_.paletteTypes
          w_.offset32((w_) => {
            for (const item of paletteTypes) {
              w_.u32(item.value)
            }
          })
        }
        if (d_.paletteLabels === null) {
          w_.u32(0)
        } else {
          const paletteLabels = d_.paletteLabels
          w_.offset32((w_) => {
            w_.array('u16', paletteLabels)
          })
        }
        if (d_.paletteEntryLabels === null) {
          w_.u32(0)
        } else {
          const paletteEntryLabels = d_.paletteEntryLabels
          w_.offset32((w_) => {
            w_.array('u16', paletteEntryLabels)
          })
        }
      })
      return w_.toBuffer()
    }
    default:
      throw new Error(`Unknown CpalTable version`)
  }
}

export interface ColorRecord {
  b: number
  g: number
  r: number
  /** 0 is transparent, 255 is opaque */
  a: number
}

export function readColorRecord(r_: Reader): ColorRecord {
  const b = r_.u8()
  const g = r_.u8()
  const r = r_.u8()
  const a = r_.u8()

  return {
    b,
    g,
    r,
    a,
  }
}

export function writeColorRecord(w_: Writer, d_: ColorRecord): void {
  w_.u8(d_.b)
  w_.u8(d_.g)
  w_.u8(d_.r)
  w_.u8(d_.a)
}
