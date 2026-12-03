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
        for (const item of d.bearings) {
          w.i16(item)
        }

        return w.toBuffer()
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
        for (const item of d.values) {
          w.u16(item)
        }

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
        const values = r.array(Math.floor((r.length - r.offset) / 2), (r) => r.i16())

        return {
          version,
          values,
        }
      }

      export function writeTable(d: Table): Uint8Array {
        const w = new Writer(2 + d.values.length * 2)

        w.u16(d.version)
        for (const item of d.values) {
          w.i16(item)
        }

        return w.toBuffer()
      }

      export interface Bytes {
        version: number
        data: Uint8Array
      }

      export function readBytes(r: Reader): Bytes {
        const version = r.u16()
        const data = r.u8Array(r.length - r.offset)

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

  it('generates aliases for tables that are a single array or byte block', () => {
    const Values = s.alias('Values', s.array(s.toEnd, s.i16()), 'Some values')
    const Program = s.alias('Program', s.bytes(s.toEnd))

    expect(gen({ Values, Program })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      /** Some values */
      export type Values = number[]

      export function readValues(r: Reader): Values {
        return r.array(Math.floor((r.length - r.offset) / 2), (r) => r.i16())
      }

      export function writeValues(d: Values): Uint8Array {
        const w = new Writer(d.length * 2)
        for (const item of d) {
          w.i16(item)
        }
        return w.toBuffer()
      }

      export type Program = Uint8Array

      export function readProgram(r: Reader): Program {
        return r.u8Array(r.length - r.offset)
      }

      export function writeProgram(d: Program): Uint8Array {
        const w = new Writer(d.length)
        w.buffer(d)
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
      gen({ T: s.struct('T', { items: s.array(s.toEnd, Inner) }) }),
    ).toThrow('Inner: args are only supported in top-level structs')
  })

  it('throws for an alias with a counted array', () => {
    expect(() => gen({ A: s.alias('A', s.array('count', s.u16())) })).toThrow(
      "A: an alias's array count must be s.toEnd",
    )
  })
})

function gen(module: Record<string, unknown>) {
  return generate(module, 'schema.ts')
}
