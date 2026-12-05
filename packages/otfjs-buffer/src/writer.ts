import { to2dot14 } from './bit.js'
import { toLongDateTime } from './date.js'
import {
  assert,
  asUint8Array,
  computeChecksum,
  getAlignPadding,
} from './utils.js'

/** Writer methods that write a single number. */
export type NumberType =
  'u8' | 'i8' | 'u16' | 'i16' | 'u24' | 'u32' | 'i32' | 'f2dot14'

/** An offset whose target hasn't been written yet. */
interface PendingOffset {
  /** Where the offset itself is. */
  at: number
  size: 2 | 4
  write: (w: Writer) => void
  key: unknown
}

/** A table that offsets are relative to. */
interface TableScope {
  start: number
  offsets: PendingOffset[]
}

export class Writer {
  public data: ArrayBuffer
  public view: DataView
  public offset = 0
  private maxOffset = 0
  #tables: TableScope[] = []

  constructor(size = 1024) {
    this.data = new ArrayBuffer(size)
    this.view = new DataView(this.data)
  }

  get length(): number {
    return Math.max(this.offset, this.maxOffset)
  }

  // alias for length, to be compatible with ArrayBuffer
  get byteLength(): number {
    return this.length
  }

  get capacity(): number {
    return this.data.byteLength
  }

  public toBuffer(): Uint8Array {
    return new Uint8Array(this.data, 0, this.length)
  }

  public u8(val: number) {
    this.maybeResize(1)
    this.view.setUint8(this.offset, val)
    this.offset += 1
  }

  public i8(val: number) {
    this.maybeResize(1)
    this.view.setInt8(this.offset, val)
    this.offset += 1
  }

  public u16(val: number) {
    this.maybeResize(2)
    this.view.setUint16(this.offset, val)
    this.offset += 2
  }

  public i16(val: number) {
    this.maybeResize(2)
    this.view.setInt16(this.offset, val)
    this.offset += 2
  }

  public u24(val: number) {
    this.maybeResize(3)
    const buff = new ArrayBuffer(4)
    new DataView(buff).setUint32(0, val)
    const arr = new Uint8Array(buff)
    this.view.setUint8(this.offset, arr[1])
    this.view.setUint8(this.offset + 1, arr[2])
    this.view.setUint8(this.offset + 2, arr[3])
    this.offset += 3
  }

  public u32(val: number) {
    this.maybeResize(4)
    this.view.setUint32(this.offset, val)
    this.offset += 4
  }

  public i32(val: number) {
    this.maybeResize(4)
    this.view.setInt32(this.offset, val)
    this.offset += 4
  }

  public i64(val: bigint) {
    this.maybeResize(8)
    this.view.setBigInt64(this.offset, val)
    this.offset += 8
  }

  public f2dot14(val: number) {
    assert(val >= -2 && val < 2, 'f2dot14 must be between -2 and 2')
    this.u16(to2dot14(val))
  }

  public date(date: Date) {
    this.i64(toLongDateTime(date))
  }

  /** Write each value in `values` as `type`, e.g. `w.array('u16', offsets)`. */
  public array(type: NumberType, values: Iterable<number>) {
    for (const val of values) this[type](val)
  }

  public tag(val: string) {
    assert(val.length === 4, 'Tag must be 4 characters long')
    // do this first to avoid potentially resizing more than once
    this.maybeResize(4)
    this.u8(val.charCodeAt(0))
    this.u8(val.charCodeAt(1))
    this.u8(val.charCodeAt(2))
    this.u8(val.charCodeAt(3))
  }

  public utf16(val: string) {
    for (let i = 0, n = val.length; i < n; ++i) {
      this.u16(val.charCodeAt(i))
    }
  }

  public skip(n: number): void {
    this.maybeResize(n)
    this.offset += n
  }

  public pad(n: number): void {
    const p = getAlignPadding(this.length, n)
    if (p) this.skip(p)
  }

  public buffer(val: Writer | ArrayBufferLike | ArrayBufferView, align = 0) {
    const buff = val instanceof Writer ? val.toBuffer() : asUint8Array(val)
    let length = buff.byteLength
    if (length === 0) return

    length += align ? getAlignPadding(this.offset + length, align) : 0

    this.maybeResize(length)
    new Uint8Array(this.data).set(buff, this.offset)
    this.offset += length
  }

  public at(offset: number, fn: (writer: Writer) => void) {
    const oldOffset = this.offset
    this.offset = offset

    fn(this)

    const newOffset = this.offset
    this.maxOffset = this.length
    this.offset = oldOffset

    return newOffset - offset
  }

  /**
   * Writes a table with `write`. Offsets written inside it with `offset16`
   * and `offset32` are relative to the table's start. Once `write` returns,
   * the target of each offset is written after the table, in the order the
   * offsets were written, and the offset is filled in. Each target is a
   * table of its own, so offsets inside it are relative to the target.
   *
   * A target whose bytes, including everything it points to, match an
   * earlier target of the same table isn't written again; its offset points
   * at the earlier one. So does a target with the same `key` as an earlier
   * one, without being written to compare.
   */
  public table(write: (w: Writer) => void): void {
    const table: TableScope = { start: this.offset, offsets: [] }
    this.#tables.push(table)
    try {
      write(this)
    } finally {
      this.#tables.pop()
    }

    // Targets written so far, so identical ones can be shared
    const written: { start: number; end: number }[] = []
    const byKey = new Map<unknown, number>()

    for (const { at, size, write: writeTarget, key } of table.offsets) {
      let start = key === undefined ? undefined : byKey.get(key)
      if (start === undefined) {
        start = this.#writeTarget(writeTarget, written)
        if (key !== undefined) byKey.set(key, start)
      }

      const offset = start - table.start
      if (size === 2 && offset > 0xffff) {
        throw new RangeError(`Offset ${offset} does not fit in 16 bits`)
      }
      this.at(at, (w) => (size === 2 ? w.u16(offset) : w.u32(offset)))
    }
  }

  /**
   * Reserves a 16-bit offset, and calls `write` to write its target after the
   * current table. Only valid inside `table`. Offsets with the same `key`
   * share one target, which is written once.
   */
  public offset16(write: (w: Writer) => void, key?: unknown): void {
    this.#reserveOffset(2, write, key)
  }

  /**
   * Reserves a 32-bit offset, and calls `write` to write its target after the
   * current table. Only valid inside `table`. Offsets with the same `key`
   * share one target, which is written once.
   */
  public offset32(write: (w: Writer) => void, key?: unknown): void {
    this.#reserveOffset(4, write, key)
  }

  public checksum() {
    return computeChecksum(new Uint8Array(this.data))
  }

  /**
   * Writes an offset's target, and returns where it starts: where it was
   * written, or where an identical target in `written` was.
   */
  #writeTarget(
    write: (w: Writer) => void,
    written: { start: number; end: number }[],
  ): number {
    const start = this.offset
    this.table(write)
    const end = this.offset

    const same = written.find((t) => this.#sameBytes(t.start, t.end, start))
    if (same) {
      this.#truncate(start)
      return same.start
    }
    written.push({ start, end })
    return start
  }

  /** Whether the bytes from `start` to `end` repeat from `other` to the end. */
  #sameBytes(start: number, end: number, other: number): boolean {
    if (end - start !== this.offset - other) return false
    const bytes = new Uint8Array(this.data)
    for (let i = 0; i < end - start; ++i) {
      if (bytes[start + i] !== bytes[other + i]) return false
    }
    return true
  }

  /** Drops everything from `offset` on, zeroing it, since `skip` doesn't. */
  #truncate(offset: number) {
    new Uint8Array(this.data, offset, this.length - offset).fill(0)
    this.offset = offset
    this.maxOffset = offset
  }

  #reserveOffset(size: 2 | 4, write: (w: Writer) => void, key: unknown) {
    const table = this.#tables.at(-1)
    assert(table !== undefined, 'offsets must be written inside Writer.table')
    table.offsets.push({ at: this.offset, size, write, key })
    this.skip(size)
  }

  private maybeResize(n: number) {
    // Doubling an empty buffer would never make room
    let size = Math.max(this.capacity, 1)
    const newOffset = this.offset + n

    if (newOffset <= size) return
    while (newOffset > size) size *= 2

    const newBuffer = new ArrayBuffer(size)
    new Uint8Array(newBuffer).set(new Uint8Array(this.data))
    this.data = newBuffer
    this.view = new DataView(this.data)
  }
}
