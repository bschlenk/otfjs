import { describe, expect, it } from 'vitest'

import { Writer } from '../writer.js'

describe('writer.ts', () => {
  describe('Writer', () => {
    it('should write u24', () => {
      const writer = new Writer()
      writer.u24(0x010203)

      const data = new Uint8Array(writer.data)
      expect(data[0]).toBe(0x01)
      expect(data[1]).toBe(0x02)
      expect(data[2]).toBe(0x03)
      expect(data[3]).toBe(0)
    })

    it('should write f2dot14', () => {
      const cases = [
        [0x7fff, 1.999939],
        [0x7000, 1.75],
        [0x0001, 0.000061],
        [0x0000, 0.0],
        [0xffff, -0.000061],
        [0x8000, -2.0],
      ]

      for (const [expected, val] of cases) {
        const writer = new Writer()
        writer.f2dot14(val)
        expect(writer.view.getUint16(0)).toBe(expected)
      }
    })

    it('should write an array of values as the given type', () => {
      const writer = new Writer()
      writer.array('u16', [1, 0x0203])
      writer.array('i8', [-1])
      expect([...writer.toBuffer()]).toEqual([0, 1, 2, 3, 0xff])
    })

    it('writes offset targets after their table, relative to it', () => {
      const w = new Writer()
      w.u8(0xff) // before the table, so the table doesn't start at 0
      w.table(() => {
        w.offset16(() => w.u8(1))
        w.offset32(() => {
          w.u8(2)
          w.offset16(() => w.u8(3))
        })
        w.u8(0xee)
      })

      expect([...w.toBuffer()]).toEqual([
        0xff,
        // table
        ...[0, 7],
        ...[0, 0, 0, 8],
        0xee,
        // first target, at 7 from the table
        1,
        // second target, at 8, with an offset relative to itself
        ...[2, 0, 3],
        // the second target's target
        3,
      ])
    })

    it('shares identical targets of a table', () => {
      const w = new Writer()
      w.table(() => {
        w.offset16(() => w.u16(7))
        w.offset16(() => w.u16(8))
        w.offset16(() => w.u16(7))
      })
      w.skip(2)

      expect([...w.toBuffer()]).toEqual([
        ...[0, 6],
        ...[0, 8],
        ...[0, 6],
        ...[0, 7],
        ...[0, 8],
        // skipped bytes, zeroed after the dropped copy of 7
        ...[0, 0],
      ])
    })

    it('writes targets with the same key once', () => {
      const w = new Writer()
      let writes = 0
      const write = (w: Writer) => {
        writes++
        w.u16(7)
      }
      w.table(() => {
        w.offset16(write, 'a')
        w.offset16(write, 'a')
      })

      expect(writes).toBe(1)
      expect([...w.toBuffer()]).toEqual([0, 4, 0, 4, 0, 7])
    })

    it('throws for 16-bit offsets that overflow', () => {
      const w = new Writer()
      expect(() =>
        w.table(() => {
          w.offset16((w) => w.u8(0))
          w.skip(0x10000)
        }),
      ).toThrow(RangeError)
    })

    it('throws for offsets outside a table', () => {
      expect(() => new Writer().offset16((w) => w.u8(0))).toThrow()
    })

    it('ends the table when writing it throws', () => {
      const w = new Writer()
      expect(() =>
        w.table(() => {
          throw new Error('oops')
        }),
      ).toThrow('oops')
      expect(() => w.offset16((w) => w.u8(0))).toThrow()
    })

    it('grows from an empty buffer', () => {
      const w = new Writer(0)
      w.u16(0x0102)
      expect([...w.toBuffer()]).toEqual([1, 2])
    })
  })
})
