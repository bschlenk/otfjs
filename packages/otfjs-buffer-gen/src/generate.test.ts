import { describe, expect, it } from 'vitest'

import { generate } from './generate.js'
import { s, type StructDef } from './schema.js'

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
        w_.offset32((w_) => w_.buffer(d_.data))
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
      import { type Reader, toHex, Writer } from '@otfjs/buffer'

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
            throw new Error(\`Unknown Table version: \${toHex(version, 2)}\`)
        }
      }

      export function writeTable(d_: Table): Uint8Array {
        switch (d_.version) {
          case 0x0001: {
            const w_ = new Writer()
            w_.table(() => {
              w_.u16(d_.version)
              w_.offset16((w_) => writeChild(w_, d_.child), d_.child)
              w_.u16(d_.values.length)
              w_.offset32((w_) => {
                w_.array('u16', d_.values)
              })
              w_.u16(d_.numLabels)
              if (d_.labels === null) {
                w_.u32(0)
              } else {
                const labels = d_.labels
                w_.offset32((w_) => {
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
        w_.offset16((w_) => w_.buffer(d_.grandchild))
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
          w_.offset32((w_) => writeSubtable(w_, d_.subtable), d_.subtable)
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
            r_.skip(6)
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
              w_.skip(6)
              if (d_.mappings === null) {
                w_.u32(0)
              } else {
                const mappings = d_.mappings
                w_.offset32((w_) => {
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
            w_.offset16((w_) => {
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

  it('throws for nested structs not given their args', () => {
    const Inner = s.struct(
      'Inner',
      { values: s.array('n', s.u16()) },
      { args: { n: s.u16() } },
    )

    expect(() =>
      gen({
        T: s.struct('T', { count: s.u16(), items: s.array('count', Inner) }),
      }),
    ).toThrow(
      'T.items: Inner needs args n, but is given none; pass them with s.with, in that order',
    )
    expect(() =>
      gen({
        T: s.struct('T', {
          count: s.u16(),
          items: s.array('count', s.with(Inner, { n: '$missing' })),
        }),
      }),
    ).toThrow("T.items: field 'missing' not found")
  })

  it('passes args to nested structs, and leaves out fields records lack', () => {
    const Format = s.flags('Format', s.u16(), { x: 0, device: 1 })
    const Device = s.struct('Device', { size: s.u16() })
    const Value = s.struct(
      'Value',
      {
        x: s.when('$format.x', s.i16()),
        device: s.when(
          '$format.device',
          s.offset16(Device, { nullable: true }),
        ),
      },
      { args: { format: Format } },
    )
    const ValueSet = s.struct(
      'ValueSet',
      {
        count: s.u16(),
        values: s.array('count', s.with(Value, { format: '$format' })),
      },
      { args: { format: Format } },
    )
    const Table = s.struct('Table', {
      format: Format,
      first: s.with(Value, { format: '$format' }),
      set: s.offset16(s.with(ValueSet, { format: '$format' })),
      flags: s.u16(),
      extra: s.when('$flags === 1', s.u16()),
    })

    expect(gen({ Table })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export class Format {
        value: number

        constructor(value = 0) {
          this.value = value
        }

        get x(): boolean {
          return (this.value & 0x1) !== 0
        }

        set x(on: boolean) {
          this.value = (on ? this.value | 0x1 : this.value & ~0x1)
        }

        get device(): boolean {
          return (this.value & 0x2) !== 0
        }

        set device(on: boolean) {
          this.value = (on ? this.value | 0x2 : this.value & ~0x2)
        }

        toJSON() {
          return {
            value: this.value,
            x: this.x,
            device: this.device,
          }
        }
      }

      export function readFormat(r_: Reader): Format {
        return new Format(r_.u16())
      }

      export interface Table {
        format: Format
        first: Value
        set: ValueSet
        flags: number
        extra?: number
      }

      export function readTable(r_: Reader): Table {
        const format = readFormat(r_)
        const first = readValue(r_, format)
        const setOffset = r_.u16()
        const flags = r_.u16()
        const extra = (flags === 1) ? r_.u16() : undefined
        const set = readValueSet(r_.subtable(setOffset), format)

        return {
          format,
          first,
          set,
          flags,
          extra,
        }
      }

      export function writeTable(d_: Table): Uint8Array {
        const w_ = new Writer()
        w_.table(() => {
          w_.u16(d_.format.value)
          writeValue(w_, d_.first, d_.format)
          w_.offset16((w_) => writeValueSet(w_, d_.set, d_.format), d_.set)
          w_.u16(d_.flags)
          if (d_.flags === 1) {
            const extra = d_.extra
            if (extra === undefined) throw new Error("extra is needed when flags === 1")
            w_.u16(extra)
          } else if (d_.extra !== undefined) {
            throw new Error("extra is only written when flags === 1")
          }
        })
        return w_.toBuffer()
      }

      export interface Value {
        x?: number
        device?: Device | null
      }

      export function readValue(r_: Reader, format: Format): Value {
        const x = (format.x) ? r_.i16() : undefined
        const deviceOffset = (format.device) ? r_.u16() : undefined
        const device = deviceOffset === undefined ? undefined : deviceOffset ? r_.follow(deviceOffset, readDevice) : null

        return {
          x,
          device,
        }
      }

      export function writeValue(w_: Writer, d_: Value, format: Format): void {
        if (format.x) {
          const x = d_.x
          if (x === undefined) throw new Error("x is needed when format.x")
          w_.i16(x)
        } else if (d_.x !== undefined) {
          throw new Error("x is only written when format.x")
        }
        if (format.device) {
          const device = d_.device
          if (device === undefined) throw new Error("device is needed when format.device")
          if (device === null) w_.u16(0)
          else w_.offset16((w_) => writeDevice(w_, device), device)
        } else if (d_.device !== undefined) {
          throw new Error("device is only written when format.device")
        }
      }

      export interface Device {
        size: number
      }

      export function readDevice(r_: Reader): Device {
        const size = r_.u16()

        return {
          size,
        }
      }

      export function writeDevice(w_: Writer, d_: Device): void {
        w_.u16(d_.size)
      }

      export interface ValueSet {
        values: Value[]
      }

      export function readValueSet(r_: Reader, format: Format): ValueSet {
        const count = r_.u16()
        const values = r_.array(count, (r_) => readValue(r_, format))

        return {
          values,
        }
      }

      export function writeValueSet(w_: Writer, d_: ValueSet, format: Format): void {
        w_.u16(d_.values.length)
        for (const item of d_.values) {
          writeValue(w_, item, format)
        }
      }
      "
    `)
  })

  it('checks arrays counted by args, and computes counts of other arrays', () => {
    // Rows get the table's width to read their cells, and its kind, which
    // only readers need
    const Row = s.struct(
      'Row',
      { cells: s.array('width', s.u16()) },
      { args: { width: s.u16(), kind: s.u16() } },
    )
    const Table = s.struct('Table', {
      width: s.u16(),
      kind: s.u16(),
      rowCount: s.u16(),
      rows: s.array(
        'rowCount',
        s.with(Row, { width: '$width', kind: '$kind' }),
      ),
      // Counts the first glyph, which isn't in the array
      glyphCount: s.computed(s.u16(), '$rest.length + 1'),
      rest: s.array('glyphCount - 1', s.u16()),
    })

    expect(gen({ Table })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export interface Table {
        width: number
        kind: number
        rows: Row[]
        rest: number[]
      }

      export function readTable(r_: Reader): Table {
        const width = r_.u16()
        const kind = r_.u16()
        const rowCount = r_.u16()
        const rows = r_.array(rowCount, (r_) => readRow(r_, width, kind))
        const glyphCount = r_.u16()
        const rest = r_.array(glyphCount - 1, (r_) => r_.u16())

        return {
          width,
          kind,
          rows,
          rest,
        }
      }

      export function writeTable(d_: Table): Uint8Array {
        const w_ = new Writer()

        w_.u16(d_.width)
        w_.u16(d_.kind)
        w_.u16(d_.rows.length)
        for (const item of d_.rows) {
          writeRow(w_, item, d_.width, d_.kind)
        }
        w_.u16(d_.rest.length + 1)
        w_.array('u16', d_.rest)

        return w_.toBuffer()
      }

      export interface Row {
        cells: number[]
      }

      export function readRow(r_: Reader, width: number, kind: number): Row {
        const cells = r_.array(width, (r_) => r_.u16())

        return {
          cells,
        }
      }

      export function writeRow(w_: Writer, d_: Row, width: number, _kind: number): void {
        if (d_.cells.length !== width) {
          throw new Error(\`cells has \${d_.cells.length} items, but width is \${width}\`)
        }
        w_.array('u16', d_.cells)
      }
      "
    `)
  })

  it('dispatches on named fields, inline, and follows offsets to custom targets', () => {
    const Sub = s.format(
      'Sub',
      s.u16(),
      { 1: s.struct('SubFormat1', { a: s.u16() }) },
      { field: 'subFormat' },
    )
    const Ext = s.format(
      'Ext',
      s.u16(),
      // Laid out on its own, as extension subtables are
      { 1: s.struct('ExtSub', { sub: s.offset32(Sub, { separate: true }) }) },
      { field: 'extType' },
    )
    const Lookup = s.format(
      'Lookup',
      s.u16(),
      {
        1: s.struct('SubLookup', {
          count: s.u16(),
          subs: s.array('count', s.offset16(Sub)),
        }),
        9: s.struct('ExtLookup', {
          ext: Ext,
          tag: s.tag(),
          params: s.offset16(
            s.custom('Params', './params.js', { args: ['tag'] }),
            {
              nullable: true,
            },
          ),
        }),
      },
      { field: 'lookupType' },
    )

    expect(gen({ Lookup })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'
      import { type Params, readParams, writeParams } from './params.js'

      export interface SubLookup {
        lookupType: 1
        subs: Sub[]
      }

      export interface ExtLookup {
        lookupType: 9
        ext: Ext
        tag: string
        params: Params | null
      }

      export type Lookup = SubLookup | ExtLookup

      export function readLookup(r_: Reader): Lookup {
        const lookupType = r_.u16()
        switch (lookupType) {
          case 1: {
            const count = r_.u16()
            const subs = r_.array(count, (r_) => r_.u16()).map((o_) => r_.follow(o_, readSub))
            return {
              lookupType,
              subs,
            }
          }
          case 9: {
            const ext = readExt(r_)
            const tag = r_.tag()
            const paramsOffset = r_.u16()
            const params = paramsOffset ? readParams(r_.subtable(paramsOffset), tag) : null
            return {
              lookupType,
              ext,
              tag,
              params,
            }
          }
          default:
            throw new Error(\`Unknown Lookup lookupType: \${lookupType}\`)
        }
      }

      export function writeLookup(d_: Lookup): Uint8Array {
        switch (d_.lookupType) {
          case 1: {
            const w_ = new Writer()
            w_.table(() => {
              w_.u16(d_.lookupType)
              w_.u16(d_.subs.length)
              for (const item of d_.subs) {
                w_.offset16((w_) => writeSub(w_, item), item)
              }
            })
            return w_.toBuffer()
          }
          case 9: {
            const w_ = new Writer()
            w_.table(() => {
              w_.u16(d_.lookupType)
              writeExt(w_, d_.ext)
              w_.tag(d_.tag)
              if (d_.params === null) {
                w_.u16(0)
              } else {
                const params = d_.params
                w_.offset16((w_) => writeParams(w_, params), params)
              }
            })
            return w_.toBuffer()
          }
          default:
            throw new Error(\`Unknown Lookup lookupType\`)
        }
      }

      export interface SubFormat1 {
        subFormat: 1
        a: number
      }

      export type Sub = SubFormat1

      export function readSub(r_: Reader): Sub {
        const subFormat = r_.u16()
        switch (subFormat) {
          case 1: {
            const a = r_.u16()
            return {
              subFormat,
              a,
            }
          }
          default:
            throw new Error(\`Unknown Sub subFormat: \${subFormat}\`)
        }
      }

      export function writeSub(w_: Writer, d_: Sub): void {
        switch (d_.subFormat) {
          case 1: {
            w_.u16(d_.subFormat)
            w_.u16(d_.a)
            return
          }
          default:
            throw new Error(\`Unknown Sub subFormat\`)
        }
      }

      export interface ExtSub {
        extType: 1
        sub: Sub
      }

      export type Ext = ExtSub

      export function readExt(r_: Reader): Ext {
        const extType = r_.u16()
        switch (extType) {
          case 1: {
            const subOffset = r_.u32()
            const sub = r_.follow(subOffset, readSub)
            return {
              extType,
              sub,
            }
          }
          default:
            throw new Error(\`Unknown Ext extType: \${extType}\`)
        }
      }

      export function writeExt(w_: Writer, d_: Ext): void {
        switch (d_.extType) {
          case 1: {
            w_.u16(d_.extType)
            w_.offset32((w_) => w_.table(() => writeSub(w_, d_.sub)), d_.sub)
            return
          }
          default:
            throw new Error(\`Unknown Ext extType\`)
        }
      }
      "
    `)
  })

  it('dispatches by conditions, with custom, conditional and selected fields', () => {
    const PartFlags = s.flags('PartFlags', s.u8(), {
      more: 0,
      wide: 1,
      scaled: 2,
      hasData: 3,
    })
    const Part = s.struct('Part', {
      flags: PartFlags,
      value: s.select({ '$flags.wide': s.i16() }, s.i8()),
      scale: s.array('flags.scaled ? 1 : 0', s.f2dot14()),
    })
    const Shape = s.match('Shape', 'count', s.i16(), {
      simple: {
        when: '$count >= 0',
        write: '$ends.length',
        struct: s.struct('SimpleShape', {
          ends: s.array('count', s.u16()),
          data: s.bytes(s.leadingCount(s.u16())),
          points: s.custom('Points', './points.js', {
            args: ['ends'],
            spread: true,
          }),
        }),
      },
      composite: {
        when: '$count < 0',
        write: '-1',
        struct: s.struct('CompositeShape', {
          parts: s.array(s.whileFlag('flags', 'more'), Part),
          data: s.when(
            '$parts.some((p) => p.flags.hasData)',
            s.bytes(s.leadingCount(s.u16())),
          ),
        }),
      },
    })

    expect(gen({ Shape })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, type Writer } from '@otfjs/buffer'
      import { type Points, readPoints, writePoints } from './points.js'

      export class PartFlags {
        value: number

        constructor(value = 0) {
          this.value = value
        }

        get more(): boolean {
          return (this.value & 0x1) !== 0
        }

        set more(on: boolean) {
          this.value = (on ? this.value | 0x1 : this.value & ~0x1)
        }

        get wide(): boolean {
          return (this.value & 0x2) !== 0
        }

        set wide(on: boolean) {
          this.value = (on ? this.value | 0x2 : this.value & ~0x2)
        }

        get scaled(): boolean {
          return (this.value & 0x4) !== 0
        }

        set scaled(on: boolean) {
          this.value = (on ? this.value | 0x4 : this.value & ~0x4)
        }

        get hasData(): boolean {
          return (this.value & 0x8) !== 0
        }

        set hasData(on: boolean) {
          this.value = (on ? this.value | 0x8 : this.value & ~0x8)
        }

        toJSON() {
          return {
            value: this.value,
            more: this.more,
            wide: this.wide,
            scaled: this.scaled,
            hasData: this.hasData,
          }
        }
      }

      export function readPartFlags(r_: Reader): PartFlags {
        return new PartFlags(r_.u8())
      }

      export interface SimpleShape extends Points {
        type: 'simple'
        ends: number[]
        data: Uint8Array
      }

      export interface CompositeShape {
        type: 'composite'
        parts: Part[]
        data: Uint8Array
      }

      export type Shape = SimpleShape | CompositeShape

      export function readShape(r_: Reader): Shape {
        const count = r_.i16()
        if (count >= 0) {
          const ends = r_.array(count, (r_) => r_.u16())
          const data = r_.u8Array(r_.u16())
          const points = readPoints(r_, ends)
          return {
            type: 'simple',
            ends,
            data,
            ...points,
          }
        }
        if (count < 0) {
          const parts = r_.arrayWhile(readPart, (item) => item.flags.more)
          const data = (parts.some((p) => p.flags.hasData)) ? r_.u8Array(r_.u16()) : new Uint8Array()
          return {
            type: 'composite',
            parts,
            data,
          }
        }
        throw new Error(\`Unknown Shape count: \${count}\`)
      }

      export function writeShape(w_: Writer, d_: Shape): void {
        switch (d_.type) {
          case 'simple': {
            w_.i16(d_.ends.length)
            w_.array('u16', d_.ends)
            w_.u16(d_.data.length)
            w_.buffer(d_.data)
            writePoints(w_, d_)
            return
          }
          case 'composite': {
            w_.i16(-1)
            for (let i = 0; i < d_.parts.length; ++i) {
              writePart(w_, d_.parts[i], i < d_.parts.length - 1)
            }
            if (d_.parts.some((p) => p.flags.hasData)) {
              w_.u16(d_.data.length)
              w_.buffer(d_.data)
            } else if (d_.data.length) {
              throw new Error("data is only written when parts.some((p) => p.flags.hasData)")
            }
            return
          }
          default:
            throw new Error(\`Unknown Shape type\`)
        }
      }

      export interface Part {
        flags: PartFlags
        value: number
        scale: number[]
      }

      export function readPart(r_: Reader): Part {
        const flags = readPartFlags(r_)
        const value = (flags.wide) ? r_.i16() : r_.i8()
        const scale = r_.array(flags.scaled ? 1 : 0, (r_) => r_.f2dot14())

        return {
          flags,
          value,
          scale,
        }
      }

      export function writePart(w_: Writer, d_: Part, more_: boolean): void {
        w_.u8(more_ ? d_.flags.value | 0x1 : d_.flags.value & ~0x1)
        if (d_.flags.wide) {
          w_.i16(d_.value)
        } else {
          w_.i8(d_.value)
        }
        w_.array('f2dot14', d_.scale)
      }
      "
    `)
  })

  it('reads and writes a custom field kept under its name', () => {
    const T = s.struct('T', {
      count: s.u16(),
      body: s.custom('Body', './body.js', { args: ['count', 'count * 2'] }),
    })
    expect(gen({ T })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'
      import { type Body, readBody, writeBody } from './body.js'

      export interface T {
        count: number
        body: Body
      }

      export function readT(r_: Reader): T {
        const count = r_.u16()
        const body = readBody(r_, count, count * 2)

        return {
          count,
          body,
        }
      }

      export function writeT(d_: T): Uint8Array {
        const w_ = new Writer()

        w_.u16(d_.count)
        writeBody(w_, d_.body)

        return w_.toBuffer()
      }
      "
    `)
  })

  it('follows 24-bit offsets, arrays of offsets, and recursive targets', () => {
    const Node: StructDef = s.struct('Node', {
      value: s.u8(),
      next: s.offset24(() => Node, { nullable: true }),
    })
    const List = s.struct('List', {
      count: s.u16(),
      nodes: s.array('count', s.offset32(Node)),
      maybe: s.array('count', s.offset16(Node, { nullable: true })),
    })
    expect(gen({ List })).toMatchInlineSnapshot(`
      "// This file is auto-generated from schema.ts.
      // Run \`pnpm generate\` to regenerate. Do not edit manually.
      import { type Reader, Writer } from '@otfjs/buffer'

      export interface List {
        nodes: Node[]
        maybe: (Node | null)[]
      }

      export function readList(r_: Reader): List {
        const count = r_.u16()
        const nodes = r_.array(count, (r_) => r_.u32()).map((o_) => r_.follow(o_, readNode))
        const maybe = r_.array(count, (r_) => r_.u16()).map((o_) => o_ ? r_.follow(o_, readNode) : null)

        return {
          nodes,
          maybe,
        }
      }

      export function writeList(d_: List): Uint8Array {
        const w_ = new Writer()
        w_.table(() => {
          w_.u16(d_.nodes.length)
          for (const item of d_.nodes) {
            w_.offset32((w_) => writeNode(w_, item), item)
          }
          for (const item of d_.maybe) {
            if (item === null) w_.u16(0)
            else w_.offset16((w_) => writeNode(w_, item), item)
          }
        })
        return w_.toBuffer()
      }

      export interface Node {
        value: number
        next: Node | null
      }

      export function readNode(r_: Reader): Node {
        const value = r_.u8()
        const nextOffset = r_.u24()
        const next = nextOffset ? r_.follow(nextOffset, readNode) : null

        return {
          value,
          next,
        }
      }

      export function writeNode(w_: Writer, d_: Node): void {
        w_.u8(d_.value)
        if (d_.next === null) {
          w_.u24(0)
        } else {
          const next = d_.next
          w_.offset24((w_) => writeNode(w_, next), next)
        }
      }
      "
    `)
  })

  it('throws for conditions on fields it cannot use', () => {
    expect(() =>
      gen({
        T: s.struct('T', {
          data: s.when('$later > 0', s.bytes(2)),
          later: s.u16(),
        }),
      }),
    ).toThrow("T.data: field 'later' must come before it")
    expect(() =>
      gen({
        T: s.struct('T', {
          count: s.u16(),
          items: s.array('count', s.u16()),
          data: s.when('$count > 0', s.bytes(2)),
        }),
      }),
    ).toThrow("T.data: 'count' is derived, so can't be used here")
  })

  it('throws for s.whileFlag over elements without the flag', () => {
    const Part = s.struct('Part', { flags: s.u16() })
    expect(() =>
      gen({
        T: s.struct('T', {
          parts: s.array(s.whileFlag('flags', 'more'), Part),
        }),
      }),
    ).toThrow(
      "s.whileFlag needs struct elements with a flags field 'flags' with a one-bit flag 'more'",
    )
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
