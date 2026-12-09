import { to2dot14, to16dot16 } from './bit.js'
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

type OffsetSize = 2 | 3 | 4

/** An offset whose target hasn't been written yet. */
interface PendingOffset {
  /** Where the offset itself is. */
  at: number
  size: OffsetSize
  write: (w: Writer) => void
  key: unknown
}

/** A table that offsets are relative to. */
interface TableScope {
  start: number
  offsets: PendingOffset[]
}

/**
 * An offset target, written into a scratch writer shared by a table's
 * targets until it's laid out.
 */
interface TargetNode {
  id: number
  /** Where its bytes are in the scratch writer. */
  start: number
  end: number
  edges: Edge[]
  /** Where it was laid out, relative to the writer. */
  position: number
}

/** Writes a target on its own, returning its bytes and its offsets. */
type WriteTarget = (write: (w: Writer) => void) => {
  start: number
  end: number
  offsets: PendingOffset[]
}

/** An offset at `at` in a table, pointing to `target`. */
interface Edge {
  at: number
  size: OffsetSize
  target: TargetNode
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

  public f16dot16(val: number) {
    this.i32(to16dot16(val))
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
   * Writes a table with `write`. Offsets written inside it with `offset16`,
   * `offset24` and `offset32` are relative to the table's start. Once
   * `write` returns, the targets of the offsets are laid out after the
   * table, and the offsets are filled in. Each target is a table of its own,
   * so offsets inside it are relative to the target, and its targets are
   * laid out with the rest.
   *
   * Targets are shared across everything the table points to, however
   * deeply: a target with the same `key` as an earlier one isn't written
   * again, and neither is one whose bytes and targets match an earlier
   * one's. Each target is laid out after every table that points to it, so
   * its offsets are positive. For a tree of targets, that's depth first, in
   * the order the offsets were written, except that targets only 32-bit
   * offsets point to come after the rest.
   *
   * Everything the table points to ends up between its start and the
   * writer's offset when `table` returns, so a table nested in another one's
   * target is laid out on its own, and can be measured.
   */
  public table(write: (w: Writer) => void): void {
    const table: TableScope = { start: this.offset, offsets: [] }
    this.#tables.push(table)
    try {
      write(this)
    } finally {
      this.#tables.pop()
    }
    if (table.offsets.length === 0) return

    // Targets are written one after another into a scratch writer, then
    // copied here in the order they're laid out
    const scratch = new Writer()
    const graph = new TargetGraph(scratch, (write) =>
      scratch.#writeTarget(write),
    )
    const edges = graph.edges(table.offsets, 0)
    const bytes = new Uint8Array(scratch.data)
    for (const node of layOut(edges)) {
      node.position = this.offset
      this.buffer(bytes.subarray(node.start, node.end))
    }

    // The table's offsets are where it was written; each target's are
    // relative to where it was laid out
    this.#fillOffsets(table.start, 0, edges)
    for (const node of graph.nodes) {
      this.#fillOffsets(node.position, node.position, node.edges)
    }
  }

  /**
   * Reserves a 16-bit offset, and calls `write` with a writer for its
   * target, to be laid out after the current table. Only valid inside
   * `table`. Offsets with the same `key` share one target, written once.
   */
  public offset16(write: (w: Writer) => void, key?: unknown): void {
    this.#reserveOffset(2, write, key)
  }

  /** Like `offset16`, for a 24-bit offset. */
  public offset24(write: (w: Writer) => void, key?: unknown): void {
    this.#reserveOffset(3, write, key)
  }

  /** Like `offset16`, for a 32-bit offset. */
  public offset32(write: (w: Writer) => void, key?: unknown): void {
    this.#reserveOffset(4, write, key)
  }

  /**
   * Writes a target at the end of this writer, returning where its bytes
   * are and the offsets it reserved, which are relative to this writer.
   */
  #writeTarget(write: (w: Writer) => void): {
    start: number
    end: number
    offsets: PendingOffset[]
  } {
    const scope: TableScope = { start: this.offset, offsets: [] }
    this.#tables.push(scope)
    try {
      write(this)
    } finally {
      this.#tables.pop()
    }
    return { start: scope.start, end: this.length, offsets: scope.offsets }
  }

  public checksum() {
    return computeChecksum(new Uint8Array(this.data))
  }

  /**
   * Fills in offsets relative to `start`. Each is at `base` plus its `at`.
   */
  #fillOffsets(start: number, base: number, edges: Edge[]) {
    for (const { at, size, target } of edges) {
      const offset = target.position - start
      if (offset >= 2 ** (size * 8)) {
        throw new RangeError(
          `Offset ${offset} does not fit in ${size * 8} bits`,
        )
      }
      this.at(base + at, (w) => {
        if (size === 2) w.u16(offset)
        else if (size === 3) w.u24(offset)
        else w.u32(offset)
      })
    }
  }

  #reserveOffset(size: OffsetSize, write: (w: Writer) => void, key: unknown) {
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

/**
 * The targets a table points to, directly or through other targets, with
 * shared ones written once.
 */
class TargetGraph {
  readonly nodes: TargetNode[] = []
  readonly #scratch: Writer
  readonly #writeTarget: WriteTarget
  readonly #byKey = new Map<unknown, TargetNode>()
  /** Targets that may be the same, by `targetBucket`. */
  readonly #buckets = new Map<number, TargetNode[]>()

  constructor(scratch: Writer, writeTarget: WriteTarget) {
    this.#scratch = scratch
    this.#writeTarget = writeTarget
  }

  /** The offsets, which are at `base` plus their position, followed. */
  edges(offsets: PendingOffset[], base: number): Edge[] {
    return offsets.map(({ at, size, write, key }) => ({
      at: at - base,
      size,
      target: this.#node(write, key),
    }))
  }

  #node(write: (w: Writer) => void, key: unknown): TargetNode {
    const known = key === undefined ? undefined : this.#byKey.get(key)
    if (known) return known

    const { start, end, offsets } = this.#writeTarget(write)
    const edges = this.edges(offsets, start)

    // Targets are the same if their bytes are, and they point to the same
    // targets from the same places. A duplicate's bytes are left in the
    // scratch writer, unused.
    const bytes = new Uint8Array(this.#scratch.data)
    const bucketKey = targetBucket(bytes, start, end, edges)
    let bucket = this.#buckets.get(bucketKey)
    if (!bucket) this.#buckets.set(bucketKey, (bucket = []))
    let node = bucket.find((n) => sameTarget(bytes, n, start, end, edges))
    if (!node) {
      node = { id: this.nodes.length, start, end, edges, position: -1 }
      this.nodes.push(node)
      bucket.push(node)
    }
    if (key !== undefined) this.#byKey.set(key, node)
    return node
  }
}

/**
 * Orders targets so each comes after every table that points to it:
 * depth first from `edges`, in offset order, holding back a target until
 * the last table pointing to it has been placed.
 *
 * Targets only 32-bit offsets point to are placed after the rest, so they
 * don't push targets of 16-bit offsets out of reach. Those are usually
 * large subtables moved behind them for that reason, like GPOS's extension
 * subtables.
 */
function layOut(edges: Edge[]): TargetNode[] {
  const parents = new Map<TargetNode, number>()
  const near = new Set<TargetNode>()
  const count = (edges: Edge[]) => {
    for (const { size, target } of edges) {
      if (size < 4) near.add(target)
      const n = parents.get(target)
      parents.set(target, (n ?? 0) + 1)
      if (n === undefined) count(target.edges)
    }
  }
  count(edges)

  const order: TargetNode[] = []
  const stack: TargetNode[] = []
  const ready: TargetNode[] = []
  const far: TargetNode[] = []
  const place = (edges: Edge[]) => {
    for (const { target } of edges) {
      parents.set(target, parents.get(target)! - 1)
    }
    // Targets now ready, in the order they're first pointed to. Marking
    // each one -1 skips the rest of the offsets to it.
    ready.length = 0
    for (const { target } of edges) {
      if (parents.get(target) === 0) {
        parents.set(target, -1)
        if (near.has(target)) ready.push(target)
        else far.push(target)
      }
    }
    // Pushed last first, so the first is popped next
    for (let i = ready.length - 1; i >= 0; --i) stack.push(ready[i])
  }

  place(edges)
  let nextFar = 0
  while (stack.length || nextFar < far.length) {
    const node = stack.length ? stack.pop()! : far[nextFar++]
    order.push(node)
    place(node.edges)
  }
  return order
}

/**
 * Groups targets that may be the same. Small ones, which are often the
 * same, like COLR's paints, are grouped by a hash. Large ones rarely share
 * a length, so they're grouped by length, which is quicker.
 */
function targetBucket(
  bytes: Uint8Array,
  start: number,
  end: number,
  edges: Edge[],
): number {
  const length = end - start
  return length > 256 ? -length : hashTarget(bytes, start, end, edges)
}

/** An FNV-1a hash of a target's bytes and offsets, as an unsigned number. */
function hashTarget(
  bytes: Uint8Array,
  start: number,
  end: number,
  edges: Edge[],
): number {
  let hash = 0x811c9dc5
  for (let i = start; i < end; ++i) {
    hash = Math.imul(hash ^ bytes[i], 0x01000193)
  }
  for (const { target } of edges) {
    hash = Math.imul(hash ^ target.id, 0x01000193)
  }
  return hash >>> 0
}

/** Whether `node` is the same as the target from `start` to `end`. */
function sameTarget(
  bytes: Uint8Array,
  node: TargetNode,
  start: number,
  end: number,
  edges: Edge[],
) {
  if (node.end - node.start !== end - start) return false
  if (node.edges.length !== edges.length) return false
  for (let i = 0; i < edges.length; ++i) {
    const a = node.edges[i]
    const b = edges[i]
    if (a.at !== b.at || a.size !== b.size || a.target !== b.target) {
      return false
    }
  }
  for (let i = 0; i < end - start; ++i) {
    if (bytes[node.start + i] !== bytes[start + i]) return false
  }
  return true
}
