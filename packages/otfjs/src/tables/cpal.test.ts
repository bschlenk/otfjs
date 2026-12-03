import { Reader, Writer } from '@otfjs/buffer'
import { describe, expect, it } from 'vitest'

import { getPalettes } from '../fns/get-palettes.js'
import { buildFont } from '../font-builder.js'
import { FontHandle } from '../font-handle.js'
import {
  type CpalTable,
  PaletteType,
  readCpalTable,
  writeCpalTable,
} from './cpal.js'

describe('CPAL', () => {
  it('reads palettes from colorRecordsArrayOffset', () => {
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

    const font = new FontHandle(buildFont({ tables: { CPAL: w.toBuffer() } }))
    expect(getPalettes(font)).toEqual([
      [{ r: 1, g: 2, b: 3, a: 1 }],
      [{ r: 10, g: 20, b: 30, a: 0.2 }],
    ])
    expect(getPalettes(font)).toBe(getPalettes(font))
  })

  it('gives no palettes for a font without CPAL', () => {
    const font = new FontHandle(buildFont({ tables: {} }))
    expect(getPalettes(font)).toEqual([])
  })

  it('round-trips version 0', () => {
    const cpal: CpalTable = {
      version: 0,
      numPaletteEntries: 2,
      colorRecords: [
        { r: 3, g: 2, b: 1, a: 255 },
        { r: 6, g: 5, b: 4, a: 0 },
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
        { r: 3, g: 2, b: 1, a: 255 },
        { r: 6, g: 5, b: 4, a: 128 },
      ],
      colorRecordIndices: [0, 1],
      paletteTypes: [new PaletteType(1), new PaletteType(2)],
      paletteLabels: [256, 0xffff],
      paletteEntryLabels: null,
    }

    expect(readCpalTable(new Reader(writeCpalTable(cpal)))).toEqual(cpal)
  })
})
