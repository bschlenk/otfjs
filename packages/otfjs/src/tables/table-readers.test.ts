import { describe, expect, it } from 'vitest'

import { buildFont } from '../font-builder.js'
import { FontHandle } from '../font-handle.js'
import {
  type CmapSubtable,
  type CmapTable,
  CmapTableReader,
  CmapTableWriter,
  CmapTag,
} from './cmap.js'
import { CvtTableReader, CvtTableWriter } from './cvt.js'
import { FpgmTableReader, FpgmTableWriter } from './fpgm.js'
import { HeadTableReader, HeadTableWriter } from './head.js'
import { HheaTableReader } from './hhea.js'
import { type HmtxTable, HmtxTableReader, HmtxTableWriter } from './hmtx.js'
import { LocaTableReader } from './loca.js'
import { MaxpTableReader } from './maxp.js'
import { PrepTableReader, PrepTableWriter } from './prep.js'

describe('table readers', () => {
  it('hmtx reads its dependencies from hhea and maxp', () => {
    const hmtx = bytes(2 * 4 + 1 * 2, (v) => {
      v.setUint16(0, 500)
      v.setInt16(2, 10)
      v.setUint16(4, 600)
      v.setInt16(6, -20)
      v.setInt16(8, 30)
    })
    const font = new FontHandle(
      buildFont({ tables: { hhea: hhea(2), maxp: maxp(3), hmtx } }),
    )

    expect(font.readTable(HmtxTableReader)).toEqual({
      longHorMetrics: [
        { advanceWidth: 500, leftSideBearing: 10 },
        { advanceWidth: 600, leftSideBearing: -20 },
      ],
      leftSideBearings: [30],
    })
    expect(font.readTable(HheaTableReader).numberOfHMetrics).toBe(2)
    expect(font.readTable(MaxpTableReader).numGlyphs).toBe(3)
  })

  it('loca reads its dependencies from head and maxp', () => {
    const loca = bytes(3 * 2, (v) => {
      v.setUint16(0, 0)
      v.setUint16(2, 5)
      v.setUint16(4, 9)
    })
    const font = new FontHandle(
      buildFont({ tables: { head: head(0), maxp: maxp(2), loca } }),
    )

    expect(font.readTable(LocaTableReader)).toEqual([0, 10, 18])
    expect(font.readTable(HeadTableReader).unitsPerEm).toBe(1000)
  })

  it('reads head with any minorVersion or fontDirectionHint', () => {
    const data = head(0)
    const view = new DataView(data.buffer)
    view.setUint16(2, 1) // minorVersion
    view.setInt16(48, 0) // fontDirectionHint
    const font = new FontHandle(buildFont({ tables: { head: data } }))

    const table = font.readTable(HeadTableReader)
    expect(table.minorVersion).toBe(1)
    expect(table.fontDirectionHint).toBe(0)
  })

  it('writes head with default minorVersion and fontDirectionHint', () => {
    const font = new FontHandle(buildFont({ tables: { head: head(0) } }))
    const {
      minorVersion: _minor,
      fontDirectionHint: _hint,
      ...rest
    } = font.readTable(HeadTableReader)

    const written = new FontHandle(
      buildFont({ tables: { head: HeadTableWriter.write(rest) } }),
    ).readTable(HeadTableReader)
    expect(written.minorVersion).toBe(0)
    expect(written.fontDirectionHint).toBe(2)
  })

  it('reads cvt as i16s and fpgm as raw bytes', () => {
    const font = new FontHandle(
      buildFont({
        tables: {
          'cvt ': bytes(4, (v) => {
            v.setInt16(0, -1)
            v.setInt16(2, 7)
          }),
          fpgm: new Uint8Array([1, 2, 3, 4]),
        },
      }),
    )

    expect(font.readTable(CvtTableReader)).toEqual([-1, 7])
    expect([...font.readTable(FpgmTableReader)]).toEqual([1, 2, 3, 4])
  })

  it('round-trips cvt, fpgm and prep through their writers', () => {
    const cvt = [-1, 7, 300]
    const fpgm = new Uint8Array([0xb0, 1, 0x2c, 0x2d])
    const prep = new Uint8Array([0xb0, 0])
    const font = new FontHandle(
      buildFont({
        tables: {
          [CvtTableWriter.tag]: CvtTableWriter.write(cvt),
          [FpgmTableWriter.tag]: FpgmTableWriter.write(fpgm),
          [PrepTableWriter.tag]: PrepTableWriter.write(prep),
        },
      }),
    )

    expect(font.readTable(CvtTableReader)).toEqual(cvt)
    expect(font.readTable(FpgmTableReader)).toEqual(fpgm)
    expect(font.readTable(PrepTableReader)).toEqual(prep)
  })

  it('round-trips hmtx through its writer', () => {
    const hmtx: HmtxTable = {
      longHorMetrics: [
        { advanceWidth: 500, leftSideBearing: 10 },
        { advanceWidth: 600, leftSideBearing: -20 },
      ],
      leftSideBearings: [30, -40],
    }
    const font = new FontHandle(
      buildFont({
        tables: {
          hhea: hhea(2),
          maxp: maxp(4),
          hmtx: HmtxTableWriter.write(hmtx),
        },
      }),
    )

    expect(font.readTable(HmtxTableReader)).toEqual(hmtx)
  })

  it('round-trips cmap through its writer and reader', () => {
    const cmap: CmapTable = {
      version: 0,
      encodingRecords: [
        {
          platformId: 3,
          encodingId: 1,
          subtable: {
            format: 4,
            language: 0,
            endCodes: [0x41, 0xffff],
            startCodes: [0x41, 0xffff],
            idDeltas: [-0x40, 1],
            idRangeOffsets: [0, 0],
            glyphIdArray: [],
          },
        },
      ],
    }

    const data = CmapTableWriter.write(cmap)
    const font = new FontHandle(buildFont({ tables: { [CmapTag]: data } }))
    expect(font.readTable(CmapTableReader)).toEqual(cmap)
  })

  it('round-trips cmap subtables in every format', () => {
    const subtables: CmapSubtable[] = [
      { format: 0, language: 0, glyphIdArray: new Array<number>(256).fill(3) },
      { format: 2, language: 0, data: new Uint8Array([1, 2, 3]) },
      { format: 6, language: 0, firstCode: 0x41, glyphIdArray: [1, 2] },
      { format: 8, language: 0, data: new Uint8Array([4, 5]) },
      { format: 10, language: 0, startCharCode: 0x10000, glyphIdArray: [7] },
      {
        format: 13,
        language: 0,
        groups: [{ startCharCode: 0x41, endCharCode: 0x5a, glyphId: 9 }],
      },
    ]
    const cmap: CmapTable = {
      version: 0,
      encodingRecords: subtables.map((subtable, i) => ({
        platformId: 0,
        encodingId: i,
        subtable,
      })),
    }

    const data = CmapTableWriter.write(cmap)
    const font = new FontHandle(buildFont({ tables: { [CmapTag]: data } }))
    expect(font.readTable(CmapTableReader)).toEqual(cmap)
  })

  it('writes cmap subtables shared by several records once', () => {
    const subtable: CmapSubtable = {
      format: 6,
      language: 0,
      firstCode: 0x41,
      glyphIdArray: [1],
    }
    const cmap: CmapTable = {
      version: 0,
      encodingRecords: [
        { platformId: 0, encodingId: 3, subtable },
        { platformId: 3, encodingId: 1, subtable: { ...subtable } },
      ],
    }

    // The header, two records, and one 12-byte subtable
    expect(CmapTableWriter.write(cmap).byteLength).toBe(4 + 2 * 8 + 12)
  })
})

function bytes(size: number, fill: (view: DataView) => void) {
  const data = new Uint8Array(size)
  fill(new DataView(data.buffer))
  return data
}

function maxp(numGlyphs: number) {
  return bytes(6, (v) => {
    v.setUint32(0, 0x00005000)
    v.setUint16(4, numGlyphs)
  })
}

function hhea(numberOfHMetrics: number) {
  return bytes(36, (v) => {
    v.setUint32(0, 0x00010000)
    v.setUint16(34, numberOfHMetrics)
  })
}

function head(indexToLocFormat: number) {
  return bytes(54, (v) => {
    v.setUint16(0, 1)
    v.setUint32(12, 0x5f0f3cf5)
    v.setUint16(18, 1000)
    v.setInt16(48, 2)
    v.setInt16(50, indexToLocFormat)
  })
}
