import { describe, expect, it } from 'vitest'

import { generate } from './generate.js'
import { s } from './schema.js'

describe('generate', () => {
  it('passes args to the reader and reads arrays counted by them', () => {
    const Metric = s.struct('Metric', {
      advance: s.u16(),
      bearing: s.i16(),
    })
    const Table = s.struct(
      'Table',
      {
        metrics: s.array('numMetrics', Metric),
        bearings: s.array('numGlyphs - numMetrics', s.i16()),
      },
      { args: { numMetrics: s.u16(), numGlyphs: s.u16() } },
    )

    expect(gen({ Table })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export interface Table {
        metrics: Metric[]
        bearings: number[]
      }

      export function readTable(r: Reader, numMetrics: number, numGlyphs: number): Table {
        const metrics = r.array(numMetrics, readMetric)
        const bearings = r.array(numGlyphs - numMetrics, (r) => r.i16())

        return {
          metrics,
          bearings,
        }
      }

      export function writeTable(d: Table): Uint8Array {
        const w = new Writer(d.metrics.length * 4 + d.bearings.length * 2)

        for (const item of d.metrics) {
          writeMetric(w, item)
        }
        w.array('i16', d.bearings)

        return w.toBuffer()
      }

      export interface Metric {
        advance: number
        bearing: number
      }

      export function readMetric(r: Reader): Metric {
        const advance = r.u16()
        const bearing = r.i16()

        return {
          advance,
          bearing,
        }
      }

      export function writeMetric(w: Writer, d: Metric): void {
        w.u16(d.advance)
        w.i16(d.bearing)
      }
      "
    `)
  })

  it('keeps fields that a count expression uses', () => {
    const Table = s.struct('Table', {
      countX2: s.u16(),
      values: s.array('countX2 / 2', s.u16()),
    })

    expect(gen({ Table })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export interface Table {
        countX2: number
        values: number[]
      }

      export function readTable(r: Reader): Table {
        const countX2 = r.u16()
        const values = r.array(countX2 / 2, (r) => r.u16())

        return {
          countX2,
          values,
        }
      }

      export function writeTable(d: Table): Uint8Array {
        const w = new Writer(2 + d.values.length * 2)

        w.u16(d.countX2)
        w.array('u16', d.values)

        return w.toBuffer()
      }
      "
    `)
  })

  it('reads arrays and bytes to the end of the table', () => {
    const Table = s.struct('Table', {
      version: s.u16(),
      values: s.array(s.toEnd, s.i16()),
    })
    const Bytes = s.struct('Bytes', {
      version: s.u16(),
      data: s.bytes(s.toEnd),
    })

    expect(gen({ Table, Bytes })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export interface Table {
        version: number
        values: number[]
      }

      export function readTable(r: Reader): Table {
        const version = r.u16()
        const values = r.array(Math.floor(r.remaining / 2), (r) => r.i16())

        return {
          version,
          values,
        }
      }

      export function writeTable(d: Table): Uint8Array {
        const w = new Writer(2 + d.values.length * 2)

        w.u16(d.version)
        w.array('i16', d.values)

        return w.toBuffer()
      }

      export interface Bytes {
        version: number
        data: Uint8Array
      }

      export function readBytes(r: Reader): Bytes {
        const version = r.u16()
        const data = r.u8Array()

        return {
          version,
          data,
        }
      }

      export function writeBytes(d: Bytes): Uint8Array {
        const w = new Writer(2 + d.data.length)

        w.u16(d.version)
        w.buffer(d.data)

        return w.toBuffer()
      }
      "
    `)
  })

  it('generates tables that are a single array or byte block', () => {
    const Values = s.whole('Values', s.array(s.toEnd, s.i16()), 'Some values')
    const Program = s.whole('Program', s.bytes(s.toEnd))

    expect(gen({ Values, Program })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      /** Some values */
      export type Values = number[]

      export function readValues(r: Reader): Values {
        return r.array(Math.floor(r.remaining / 2), (r) => r.i16())
      }

      export function writeValues(d: Values): Uint8Array {
        const w = new Writer(d.length * 2)
        w.array('i16', d)
        return w.toBuffer()
      }

      export type Program = Uint8Array

      export function readProgram(r: Reader): Program {
        return r.u8Array()
      }

      export function writeProgram(d: Program): Uint8Array {
        return d
      }
      "
    `)
  })

  it('follows offsets in records relative to their table', () => {
    const Record = s.struct('Record', {
      tag: s.tag(),
      data: s.offset32(s.bytes(s.toEnd), { length: 'dataLength' }),
      dataLength: s.u32(),
    })
    const Table = s.struct('Table', {
      count: s.u32(),
      records: s.array('count', Record),
    })

    expect(gen({ Table })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export interface Table {
        records: Record[]
      }

      export function readTable(r: Reader): Table {
        const count = r.u32()
        const records = r.array(count, readRecord)

        return {
          records,
        }
      }

      export function writeTable(d: Table): Uint8Array {
        const w = new Writer()
        w.table(() => {
          w.u32(d.records.length)
          for (const item of d.records) {
            writeRecord(w, item)
          }
        })
        return w.toBuffer()
      }

      export interface Record {
        tag: string
        data: Uint8Array
      }

      export function readRecord(r: Reader): Record {
        const tag = r.tag()
        const dataOffset = r.u32()
        const dataLength = r.u32()
        const data = r.subtable(dataOffset, dataLength).u8Array()

        return {
          tag,
          data,
        }
      }

      export function writeRecord(w: Writer, d: Record): void {
        w.tag(d.tag)
        w.offset32(() => w.buffer(d.data))
        w.u32(d.data.length)
      }
      "
    `)
  })

  it('follows offsets to structs and arrays, which may be null', () => {
    const Child = s.struct('Child', {
      value: s.u16(),
      grandchild: s.offset16(s.bytes(2)),
    })
    const Table = s.versioned('Table', s.u16(), {
      1: s.struct('Table1', {
        child: s.offset16(Child),
        numValues: s.u16(),
        values: s.offset32(s.array('numValues', s.u16())),
        numLabels: s.u16(),
        labels: s.offset32(s.array('numLabels', s.u16()), { nullable: true }),
      }),
    })

    expect(gen({ Table })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export interface Table1 {
        version: 0x0001
        child: Child
        values: number[]
        numLabels: number
        labels: number[] | null
      }

      export type Table = Table1

      export function readTable(r: Reader): Table {
        const version = r.u16()
        switch (version) {
          case 0x0001: {
            const childOffset = r.u16()
            const numValues = r.u16()
            const valuesOffset = r.u32()
            const numLabels = r.u16()
            const labelsOffset = r.u32()
            const child = readChild(r.subtable(childOffset))
            const values = r.subtable(valuesOffset).array(numValues, (r) => r.u16())
            const labels = labelsOffset ? r.subtable(labelsOffset).array(numLabels, (r) => r.u16()) : null
            return {
              version,
              child,
              values,
              numLabels,
              labels,
            }
          }
          default:
            throw new Error(\`Unknown Table version: 0x\${version.toString(16).toUpperCase()}\`)
        }
      }

      export function writeTable(d: Table): Uint8Array {
        switch (d.version) {
          case 0x0001: {
            const w = new Writer()
            w.table(() => {
              w.u16(d.version)
              w.offset16(() => writeChild(w, d.child))
              w.u16(d.values.length)
              w.offset32(() => {
                w.array('u16', d.values)
              })
              w.u16(d.numLabels)
              if (d.labels === null) {
                w.u32(0)
              } else {
                const labels = d.labels
                w.offset32(() => {
                  w.array('u16', labels)
                })
              }
            })
            return w.toBuffer()
          }
          default:
            throw new Error(\`Unknown Table version\`)
        }
      }

      export interface Child {
        value: number
        grandchild: Uint8Array
      }

      export function readChild(r: Reader): Child {
        const value = r.u16()
        const grandchildOffset = r.u16()
        const grandchild = r.subtable(grandchildOffset).u8Array(2)

        return {
          value,
          grandchild,
        }
      }

      export function writeChild(w: Writer, d: Child): void {
        w.u16(d.value)
        w.offset16(() => w.buffer(d.grandchild))
      }
      "
    `)
  })

  it('throws for offsets it cannot follow', () => {
    expect(() =>
      gen({ T: s.struct('T', { a: s.offset16(s.array(s.toEnd, s.u16())) }) }),
    ).toThrow("T.a: an offset's array needs a count")

    expect(() =>
      gen({
        T: s.struct('T', {
          n: s.u16(),
          a: s.offset16(s.array('n', s.u16()), { length: 'n' }),
        }),
      }),
    ).toThrow('T.a: only offsets to bytes can have a length')

    expect(() =>
      gen({
        T: s.additive('T', s.u16(), { 0: { a: s.offset16(s.bytes(2)) } }),
      }),
    ).toThrow("T: offsets aren't supported in additive tables")
  })

  it('renames locals that would shadow the reader, writer or data', () => {
    const Table = s.struct('Table', {
      r: s.u8(),
      d: s.u8(),
      w: s.offset16(s.array('r * d', s.u8()), { nullable: true }),
    })

    expect(gen({ Table })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export interface Table {
        r: number
        d: number
        w: number[] | null
      }

      export function readTable(r: Reader): Table {
        const r_ = r.u8()
        const d_ = r.u8()
        const wOffset = r.u16()
        const w_ = wOffset ? r.subtable(wOffset).array(r_ * d_, (r) => r.u8()) : null

        return {
          r: r_,
          d: d_,
          w: w_,
        }
      }

      export function writeTable(d: Table): Uint8Array {
        const w = new Writer()
        w.table(() => {
          w.u8(d.r)
          w.u8(d.d)
          if (d.w === null) {
            w.u16(0)
          } else {
            const w_ = d.w
            w.offset16(() => {
              w.array('u8', w_)
            })
          }
        })
        return w.toBuffer()
      }
      "
    `)
  })

  it('throws for counts it cannot read', () => {
    expect(() =>
      gen({ T: s.struct('T', { values: s.array('missing', s.u16()) }) }),
    ).toThrow("T.values: count field 'missing' not found")

    expect(() =>
      gen({
        T: s.struct('T', {
          values: s.array('count', s.u16()),
          count: s.u16(),
        }),
      }),
    ).toThrow("T.values: count field 'count' must come before the array")

    expect(() =>
      gen({
        T: s.struct(
          'T',
          { values: s.array('n; alert(1)', s.u16()) },
          { args: { n: s.u16() } },
        ),
      }),
    ).toThrow("T.values: invalid count 'n; alert(1)'")
  })

  it('throws for s.toEnd over elements that vary in size', () => {
    const Inner = s.struct('Inner', {
      count: s.u16(),
      values: s.array('count', s.u16()),
    })

    expect(() =>
      gen({ T: s.struct('T', { items: s.array(s.toEnd, Inner) }) }),
    ).toThrow('s.toEnd needs elements of a fixed size, but Inner varies')
  })

  it('throws for args on a nested struct', () => {
    const Inner = s.struct(
      'Inner',
      { values: s.array('n', s.u16()) },
      { args: { n: s.u16() } },
    )

    expect(() =>
      gen({
        T: s.struct('T', { count: s.u16(), items: s.array('count', Inner) }),
      }),
    ).toThrow('Inner: args are only supported in top-level structs')
  })

  it('throws for a whole table with a counted array', () => {
    expect(() => gen({ A: s.whole('A', s.array('count', s.u16())) })).toThrow(
      "A: a whole table's array count must be s.toEnd",
    )
  })
})

function gen(module: Record<string, unknown>) {
  return generate(module, 'schema.ts')
}
