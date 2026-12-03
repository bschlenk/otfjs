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

export function readPaletteType(r: Reader): PaletteType {
  return new PaletteType(r.u32())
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

export function readCpalTable(r: Reader): CpalTable {
  const version = r.u16()
  switch (version) {
    case 0x0000: {
      const numPaletteEntries = r.u16()
      const numPalettes = r.u16()
      const numColorRecords = r.u16()
      const colorRecordsOffset = r.u32()
      const colorRecordIndices = r.array(numPalettes, (r) => r.u16())
      const colorRecords = r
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
      const numPaletteEntries = r.u16()
      const numPalettes = r.u16()
      const numColorRecords = r.u16()
      const colorRecordsOffset = r.u32()
      const colorRecordIndices = r.array(numPalettes, (r) => r.u16())
      const paletteTypesOffset = r.u32()
      const paletteLabelsOffset = r.u32()
      const paletteEntryLabelsOffset = r.u32()
      const colorRecords = r
        .subtable(colorRecordsOffset)
        .array(numColorRecords, readColorRecord)
      const paletteTypes =
        paletteTypesOffset ?
          r.subtable(paletteTypesOffset).array(numPalettes, readPaletteType)
        : null
      const paletteLabels =
        paletteLabelsOffset ?
          r.subtable(paletteLabelsOffset).array(numPalettes, (r) => r.u16())
        : null
      const paletteEntryLabels =
        paletteEntryLabelsOffset ?
          r
            .subtable(paletteEntryLabelsOffset)
            .array(numPaletteEntries, (r) => r.u16())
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

export function writeCpalTable(d: CpalTable): Uint8Array {
  switch (d.version) {
    case 0x0000: {
      const w = new Writer()
      w.table(() => {
        w.u16(d.version)
        w.u16(d.numPaletteEntries)
        w.u16(d.colorRecordIndices.length)
        w.u16(d.colorRecords.length)
        w.offset32(() => {
          for (const item of d.colorRecords) {
            writeColorRecord(w, item)
          }
        })
        w.array('u16', d.colorRecordIndices)
      })
      return w.toBuffer()
    }
    case 0x0001: {
      const w = new Writer()
      w.table(() => {
        w.u16(d.version)
        w.u16(d.numPaletteEntries)
        w.u16(d.colorRecordIndices.length)
        w.u16(d.colorRecords.length)
        w.offset32(() => {
          for (const item of d.colorRecords) {
            writeColorRecord(w, item)
          }
        })
        w.array('u16', d.colorRecordIndices)
        if (d.paletteTypes === null) {
          w.u32(0)
        } else {
          const paletteTypes = d.paletteTypes
          w.offset32(() => {
            for (const item of paletteTypes) {
              w.u32(item.value)
            }
          })
        }
        if (d.paletteLabels === null) {
          w.u32(0)
        } else {
          const paletteLabels = d.paletteLabels
          w.offset32(() => {
            w.array('u16', paletteLabels)
          })
        }
        if (d.paletteEntryLabels === null) {
          w.u32(0)
        } else {
          const paletteEntryLabels = d.paletteEntryLabels
          w.offset32(() => {
            w.array('u16', paletteEntryLabels)
          })
        }
      })
      return w.toBuffer()
    }
    default:
      throw new Error(`Unknown CpalTable version`)
  }
}

export interface ColorRecord {
  blue: number
  green: number
  red: number
  /** 0 is transparent, 255 is opaque */
  alpha: number
}

export function readColorRecord(r: Reader): ColorRecord {
  const blue = r.u8()
  const green = r.u8()
  const red = r.u8()
  const alpha = r.u8()

  return {
    blue,
    green,
    red,
    alpha,
  }
}

export function writeColorRecord(w: Writer, d: ColorRecord): void {
  w.u8(d.blue)
  w.u8(d.green)
  w.u8(d.red)
  w.u8(d.alpha)
}
