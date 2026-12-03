import { Reader, Writer } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import { getPalette } from '../fns/get-palette.js'
import {
  type CpalTable,
  PaletteType,
  readCpalTable,
  writeCpalTable,
} from './cpal.js'

describe('CPAL', () => {
  it('reads color records from colorRecordsArrayOffset', () => {
    const w = new Writer()
    w.u16(1) // version
    w.u16(1) // numPaletteEntries
    w.u16(2) // numPalettes
    w.u16(2) // numColorRecords
    w.u32(32) // colorRecordsArrayOffset: after the header and a 4-byte gap
    w.u16(0) // colorRecordIndices[0]
    w.u16(1) // colorRecordIndices[1]
    w.u32(0) // paletteTypesArrayOffset
    w.u32(0) // paletteLabelsArrayOffset
    w.u32(0) // paletteEntryLabelsArrayOffset
    w.u32(0x09090909) // unused gap
    for (const [r, g, b, a] of [
      [1, 2, 3, 255],
      [10, 20, 30, 51],
    ]) {
      // Records are BGRA.
      w.u8(b)
      w.u8(g)
      w.u8(r)
      w.u8(a)
    }

    const cpal = readCpalTable(new Reader(w.toBuffer()))
    expect(getPalette(cpal, 0)).toEqual([{ r: 1, g: 2, b: 3, a: 1 }])
    expect(getPalette(cpal, 1)).toEqual([{ r: 10, g: 20, b: 30, a: 0.2 }])
  })

  it('round-trips version 0', () => {
    const cpal: CpalTable = {
      version: 0,
      numPaletteEntries: 2,
      colorRecords: [
        { blue: 1, green: 2, red: 3, alpha: 255 },
        { blue: 4, green: 5, red: 6, alpha: 0 },
      ],
      colorRecordIndices: [0],
    }

    expect(readCpalTable(new Reader(writeCpalTable(cpal)))).toEqual(cpal)
  })

  it('round-trips version 1, with and without its optional arrays', () => {
    const cpal: CpalTable = {
      version: 1,
      numPaletteEntries: 1,
      colorRecords: [
        { blue: 1, green: 2, red: 3, alpha: 255 },
        { blue: 4, green: 5, red: 6, alpha: 128 },
      ],
      colorRecordIndices: [0, 1],
      paletteTypes: [new PaletteType(1), new PaletteType(2)],
      paletteLabels: [256, 0xffff],
      paletteEntryLabels: null,
    }

    expect(readCpalTable(new Reader(writeCpalTable(cpal)))).toEqual(cpal)
  })
})
