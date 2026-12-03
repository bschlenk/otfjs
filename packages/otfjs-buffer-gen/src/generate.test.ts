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

      export function readTable(r_: Reader, numMetrics: number, numGlyphs: number): Table {
        const metrics = r_.array(numMetrics, readMetric)
        const bearings = r_.array(numGlyphs - numMetrics, (r_) => r_.i16())

        return {
          metrics,
          bearings,
        }
      }

      export function writeTable(d_: Table): Uint8Array {
        const w_ = new Writer(d_.metrics.length * 4 + d_.bearings.length * 2)

        for (const item of d_.metrics) {
          writeMetric(w_, item)
        }
        w_.array('i16', d_.bearings)

        return w_.toBuffer()
      }

      export interface Metric {
        advance: number
        bearing: number
      }

      export function readMetric(r_: Reader): Metric {
        const advance = r_.u16()
        const bearing = r_.i16()

        return {
          advance,
          bearing,
        }
      }

      export function writeMetric(w_: Writer, d_: Metric): void {
        w_.u16(d_.advance)
        w_.i16(d_.bearing)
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

      export function readTable(r_: Reader): Table {
        const countX2 = r_.u16()
        const values = r_.array(countX2 / 2, (r_) => r_.u16())

        return {
          countX2,
          values,
        }
      }

      export function writeTable(d_: Table): Uint8Array {
        const w_ = new Writer(2 + d_.values.length * 2)

        w_.u16(d_.countX2)
        w_.array('u16', d_.values)

        return w_.toBuffer()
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

      export function readTable(r_: Reader): Table {
        const version = r_.u16()
        const values = r_.array(Math.floor(r_.remaining / 2), (r_) => r_.i16())

        return {
          version,
          values,
        }
      }

      export function writeTable(d_: Table): Uint8Array {
        const w_ = new Writer(2 + d_.values.length * 2)

        w_.u16(d_.version)
        w_.array('i16', d_.values)

        return w_.toBuffer()
      }

      export interface Bytes {
        version: number
        data: Uint8Array
      }

      export function readBytes(r_: Reader): Bytes {
        const version = r_.u16()
        const data = r_.u8Array()

        return {
          version,
          data,
        }
      }

      export function writeBytes(d_: Bytes): Uint8Array {
        const w_ = new Writer(2 + d_.data.length)

        w_.u16(d_.version)
        w_.buffer(d_.data)

        return w_.toBuffer()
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

      export function readValues(r_: Reader): Values {
        return r_.array(Math.floor(r_.remaining / 2), (r_) => r_.i16())
      }

      export function writeValues(d_: Values): Uint8Array {
        const w_ = new Writer(d_.length * 2)
        w_.array('i16', d_)
        return w_.toBuffer()
      }

      export type Program = Uint8Array

      export function readProgram(r_: Reader): Program {
        return r_.u8Array()
      }

      export function writeProgram(d_: Program): Uint8Array {
        return d_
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

      export function readTable(r_: Reader): Table {
        const count = r_.u32()
        const records = r_.array(count, readRecord)

        return {
          records,
        }
      }

      export function writeTable(d_: Table): Uint8Array {
        const w_ = new Writer()
        w_.table(() => {
          w_.u32(d_.records.length)
          for (const item of d_.records) {
            writeRecord(w_, item)
          }
        })
        return w_.toBuffer()
      }

      export interface Record {
        tag: string
        data: Uint8Array
      }

      export function readRecord(r_: Reader): Record {
        const tag = r_.tag()
        const dataOffset = r_.u32()
        const dataLength = r_.u32()
        const data = r_.subtable(dataOffset, dataLength).u8Array()

        return {
          tag,
          data,
        }
      }

      export function writeRecord(w_: Writer, d_: Record): void {
        w_.tag(d_.tag)
        w_.offset32(() => w_.buffer(d_.data))
        w_.u32(d_.data.length)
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

      export function readTable(r_: Reader): Table {
        const version = r_.u16()
        switch (version) {
          case 0x0001: {
            const childOffset = r_.u16()
            const numValues = r_.u16()
            const valuesOffset = r_.u32()
            const numLabels = r_.u16()
            const labelsOffset = r_.u32()
            const child = r_.follow(childOffset, readChild)
            const values = r_.subtable(valuesOffset).array(numValues, (r_) => r_.u16())
            const labels = labelsOffset ? r_.subtable(labelsOffset).array(numLabels, (r_) => r_.u16()) : null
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

      export function writeTable(d_: Table): Uint8Array {
        switch (d_.version) {
          case 0x0001: {
            const w_ = new Writer()
            w_.table(() => {
              w_.u16(d_.version)
              w_.offset16(() => writeChild(w_, d_.child), d_.child)
              w_.u16(d_.values.length)
              w_.offset32(() => {
                w_.array('u16', d_.values)
              })
              w_.u16(d_.numLabels)
              if (d_.labels === null) {
                w_.u32(0)
              } else {
                const labels = d_.labels
                w_.offset32(() => {
                  w_.array('u16', labels)
                })
              }
            })
            return w_.toBuffer()
          }
          default:
            throw new Error(\`Unknown Table version\`)
        }
      }

      export interface Child {
        value: number
        grandchild: Uint8Array
      }

      export function readChild(r_: Reader): Child {
        const value = r_.u16()
        const grandchildOffset = r_.u16()
        const grandchild = r_.subtable(grandchildOffset).u8Array(2)

        return {
          value,
          grandchild,
        }
      }

      export function writeChild(w_: Writer, d_: Child): void {
        w_.u16(d_.value)
        w_.offset16(() => w_.buffer(d_.grandchild))
      }
      "
    `)
  })

  it('dispatches on a format, with lengths and computed fields', () => {
    const Mapping = s.struct('Mapping', { code: s.u24(), glyph: s.u16() })
    const Subtable = s.format('Subtable', s.u16(), {
      1: s.struct('Subtable1', {
        length: s.length(s.u16()),
        doubled: s.computed(s.u16(), '$values.length * 2'),
        values: s.array('doubled / 2', s.u16()),
        rest: s.bytes('length - 6 - doubled'),
      }),
      2: s.struct('Subtable2', {
        _reserved: s.reserved(2),
        length: s.length(s.u32()),
        mappings: s.offset32(s.array(s.leadingCount(s.u32()), Mapping), {
          nullable: true,
        }),
      }),
    })
    const Table = s.struct('Table', {
      subtable: s.offset32(Subtable),
    })

    expect(gen({ Table })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export interface Table {
        subtable: Subtable
      }

      export function readTable(r_: Reader): Table {
        const subtableOffset = r_.u32()
        const subtable = r_.follow(subtableOffset, readSubtable)

        return {
          subtable,
        }
      }

      export function writeTable(d_: Table): Uint8Array {
        const w_ = new Writer()
        w_.table(() => {
          w_.offset32(() => writeSubtable(w_, d_.subtable), d_.subtable)
        })
        return w_.toBuffer()
      }

      export interface Subtable1 {
        format: 1
        values: number[]
        rest: Uint8Array
      }

      export interface Subtable2 {
        format: 2
        mappings: Mapping[] | null
      }

      export type Subtable = Subtable1 | Subtable2

      export function readSubtable(r_: Reader): Subtable {
        const format = r_.u16()
        switch (format) {
          case 1: {
            const length = r_.u16()
            const doubled = r_.u16()
            const values = r_.array(doubled / 2, (r_) => r_.u16())
            const rest = r_.u8Array(length - 6 - doubled)
            return {
              format,
              values,
              rest,
            }
          }
          case 2: {
            r_.skip(2)
            r_.skip(4)
            const mappingsOffset = r_.u32()
            const mappings = mappingsOffset ? ((r_: Reader) => r_.array(r_.u32(), readMapping))(r_.subtable(mappingsOffset)) : null
            return {
              format,
              mappings,
            }
          }
          default:
            throw new Error(\`Unknown Subtable format: \${format}\`)
        }
      }

      export function writeSubtable(w_: Writer, d_: Subtable): void {
        switch (d_.format) {
          case 1: {
            const start_ = w_.offset
            w_.u16(d_.format)
            w_.skip(2)
            w_.u16(d_.values.length * 2)
            w_.array('u16', d_.values)
            w_.buffer(d_.rest)
            const length_ = w_.offset - start_
            w_.at(start_ + 2, () => w_.u16(length_))
            return
          }
          case 2: {
            const start_ = w_.offset
            w_.table(() => {
              w_.u16(d_.format)
              w_.skip(2)
              w_.skip(4)
              if (d_.mappings === null) {
                w_.u32(0)
              } else {
                const mappings = d_.mappings
                w_.offset32(() => {
                  w_.u32(mappings.length)
                  for (const item of mappings) {
                    writeMapping(w_, item)
                  }
                })
              }
            })
            const length_ = w_.offset - start_
            w_.at(start_ + 4, () => w_.u32(length_))
            return
          }
          default:
            throw new Error(\`Unknown Subtable format\`)
        }
      }

      export interface Mapping {
        code: number
        glyph: number
      }

      export function readMapping(r_: Reader): Mapping {
        const code = r_.u24()
        const glyph = r_.u16()

        return {
          code,
          glyph,
        }
      }

      export function writeMapping(w_: Writer, d_: Mapping): void {
        w_.u24(d_.code)
        w_.u16(d_.glyph)
      }
      "
    `)
  })

  it('throws for lengths and computed fields it cannot write', () => {
    expect(() =>
      gen({
        T: s.struct('T', {
          values: s.array(s.leadingCount(s.u16()), s.u16()),
          length: s.length(s.u16()),
        }),
      }),
    ).toThrow('length: a length must follow fixed-size fields')

    expect(() =>
      gen({ T: s.struct('T', { n: s.computed(s.u16(), '$missing.length') }) }),
    ).toThrow("T.n: field 'missing' not found")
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

  it('reads and writes fields named r, w and d', () => {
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

      export function readTable(r_: Reader): Table {
        const r = r_.u8()
        const d = r_.u8()
        const wOffset = r_.u16()
        const w = wOffset ? r_.subtable(wOffset).array(r * d, (r_) => r_.u8()) : null

        return {
          r,
          d,
          w,
        }
      }

      export function writeTable(d_: Table): Uint8Array {
        const w_ = new Writer()
        w_.table(() => {
          w_.u8(d_.r)
          w_.u8(d_.d)
          if (d_.w === null) {
            w_.u16(0)
          } else {
            const w = d_.w
            w_.offset16(() => {
              w_.array('u8', w)
            })
          }
        })
        return w_.toBuffer()
      }
      "
    `)
  })

  it('imports the types of typed fields', () => {
    const Table = s.struct('Table', {
      platform: s.typed(s.u16(), 'PlatformId', '../enums.js'),
      platforms: s.array(
        s.toEnd,
        s.typed(s.u16(), 'PlatformId', '../enums.js'),
      ),
    })

    const code = gen({ Table })!
    expect(code).toContain("import type { PlatformId } from '../enums.js'\n")
    expect(code).toContain('  platform: PlatformId\n')
    expect(code).toContain('  platforms: PlatformId[]\n')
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
