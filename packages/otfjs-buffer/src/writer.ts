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
  /** The key of the first offset it was written for. */
  key: unknown
  /** Where it was laid out, relative to the table. */
  position: number

  // Set while laying out
  /** How many offsets point to it. */
  parentCount: number
  /** The first table found pointing to it. */
  parent: TargetNode | null
  /** Whether an offset shorter than 32 bits points to it. */
  near: boolean
  /** The last position its parents' 16- and 24-bit offsets reach. */
  deadline: number
  /** Parents not yet laid out. */
  pending: number
  /** The last traversal that saw it. */
  visit: number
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

/** An offset that doesn't fit, however a table's targets are laid out. */
export interface OffsetOverflow {
  /**
   * The keys of the targets leading from the table to the one holding the
   * offset, which is last. Empty if the table holds it itself. Targets
   * written without a key have an undefined one. A target reached in more
   * than one way has one of them.
   */
  path: unknown[]
  /** The key of the target. */
  target: unknown
  /** The offset, in bytes. */
  offset: number
  /** The offset's size, in bytes. */
  size: OffsetSize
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
   * its offsets are positive, in an order that keeps the targets of 16- and
   * 24-bit offsets in reach: the targets of each table only 32-bit offsets
   * point to are laid out together after it, and within those, the target
   * the offsets to it need soonest comes next. A shared target that can't
   * be in reach of every table pointing to it is written again. If offsets
   * still don't fit, this throws an `OffsetOverflowError`.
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
    const root = graph.root(
      table.offsets,
      table.start,
      this.offset - table.start,
    )
    const order = layOut(root, graph)
    const bytes = new Uint8Array(scratch.data)
    for (const node of order) {
      this.buffer(bytes.subarray(node.start, node.end))
    }

    // Each table's offsets are relative to where it was laid out
    this.#fillOffsets(table.start, root)
    for (const node of order) {
      this.#fillOffsets(table.start + node.position, node)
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

  /** Fills in the offsets of `node`, which was laid out at `at`. */
  #fillOffsets(at: number, node: TargetNode) {
    for (const { at: offsetAt, size, target } of node.edges) {
      const offset = target.position - node.position
      this.at(at + offsetAt, (w) => {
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
 * Thrown by `Writer.table` when offsets don't fit, however the table's
 * targets are laid out, listing them. Callers that can restructure what
 * they write, like moving subtables behind 32-bit offsets, can use the keys
 * they passed to find what to change, and write it again.
 */
export class OffsetOverflowError extends RangeError {
  readonly overflows: OffsetOverflow[]
  readonly #sizeOf: (key: unknown) => number | undefined

  constructor(
    overflows: OffsetOverflow[],
    sizeOf: (key: unknown) => number | undefined,
  ) {
    const [{ offset, size }] = overflows
    const more =
      overflows.length > 1 ? `, and ${overflows.length - 1} more` : ''
    super(`Offset ${offset} does not fit in ${size * 8} bits${more}`)
    this.name = 'OffsetOverflowError'
    this.overflows = overflows
    this.#sizeOf = sizeOf
  }

  /**
   * The size of the target written for `key`, with everything it reaches
   * with 16- and 24-bit offsets, counting shared targets once. Undefined if
   * no target has that key.
   */
  sizeOf(key: unknown): number | undefined {
    return this.#sizeOf(key)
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

  /**
   * A node for the table itself, which is `size` bytes and laid out at 0,
   * with its offsets, which are at `start` plus their position.
   */
  root(offsets: PendingOffset[], start: number, size: number): TargetNode {
    const root = createNode(-1, 0, size, [], undefined)
    root.edges = this.edges(offsets, start)
    root.position = 0
    return root
  }

  /** The target written with `key`, if there is one. */
  get(key: unknown): TargetNode | undefined {
    return this.#byKey.get(key)
  }

  /** A copy of `node`, with the same bytes, pointing to the same targets. */
  copy(node: TargetNode): TargetNode {
    const edges = node.edges.map((edge) => ({ ...edge }))
    const copy = createNode(
      this.nodes.length,
      node.start,
      node.end,
      edges,
      node.key,
    )
    this.nodes.push(copy)
    return copy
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
      node = createNode(this.nodes.length, start, end, edges, key)
      this.nodes.push(node)
      bucket.push(node)
    }
    if (key !== undefined) this.#byKey.set(key, node)
    return node
  }
}

/** The largest offset of each size, in bytes. */
const MAX_OFFSET = [0, 0xff, 0xffff, 0xffffff, 0xffffffff]

/** How many times to separate shared targets before giving up. */
const MAX_ROUNDS = 64

/** Marks nodes seen by a traversal. */
let visits = 0

/**
 * Lays out the targets `root` reaches, setting their positions relative to
 * it, and returns them in order, as `orderTargets` does.
 *
 * A target shared by tables too far apart for all of them to reach it is
 * written again, after the tables that can't, as many times as needed. If
 * that isn't enough, this throws an `OffsetOverflowError`.
 */
function layOut(root: TargetNode, graph: TargetGraph): TargetNode[] {
  for (let round = 1; ; ++round) {
    collect(root)
    const order = orderTargets(root)

    const overflows = findOverflows(root, order)
    if (overflows.length === 0) return order
    if (round === MAX_ROUNDS || !separateShared(overflows, graph)) {
      throw new OffsetOverflowError(
        overflows.map(({ node, edge, offset }) => ({
          path: pathTo(node),
          target: edge.target.key,
          offset,
          size: edge.size,
        })),
        (key) => {
          const node = graph.get(key)
          return node && reachSize(node)
        },
      )
    }
  }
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

function createNode(
  id: number,
  start: number,
  end: number,
  edges: Edge[],
  key: unknown,
): TargetNode {
  return {
    id,
    start,
    end,
    edges,
    key,
    position: -1,
    parentCount: 0,
    parent: null,
    near: false,
    deadline: Infinity,
    pending: 0,
    visit: 0,
  }
}

/** Counts the offsets to each target `root` reaches, afresh. */
function collect(root: TargetNode) {
  const visit = ++visits
  root.visit = visit
  const stack = [root]
  while (stack.length) {
    const node = stack.pop()!
    for (const { size, target } of node.edges) {
      if (target.visit !== visit) {
        target.visit = visit
        target.parentCount = 0
        target.parent = node
        target.near = false
        target.pending = 0
        target.deadline = Infinity
        target.position = -1
        stack.push(target)
      }
      target.parentCount++
      target.pending++
      if (size < 4) target.near = true
    }
  }
}

/**
 * Orders the targets `root` reaches so each comes after every table
 * pointing to it, setting their positions.
 *
 * The table and each target only 32-bit offsets point to start a space:
 * the targets laid out after it until the next one, which are what it
 * reaches with shorter offsets, and haven't been laid out already. Spaces
 * come in the order their starts were written. Within one, of the targets
 * whose parents have all been laid out, the one needed soonest comes next:
 * the one with the earliest deadline, the last position the offsets to it
 * reach, or the smallest of those with the same one.
 */
function orderTargets(root: TargetNode): TargetNode[] {
  const order: TargetNode[] = []
  const near = new Heap<TargetNode>(
    (a, b) =>
      a.deadline - b.deadline ||
      a.end - a.start - (b.end - b.start) ||
      a.id - b.id,
  )
  const far = new Heap<TargetNode>((a, b) => a.id - b.id)
  const place = (node: TargetNode) => {
    for (const { size, target } of node.edges) {
      if (size < 4) {
        const deadline = node.position + MAX_OFFSET[size]
        if (deadline < target.deadline) target.deadline = deadline
      }
      if (--target.pending === 0) (target.near ? near : far).push(target)
    }
  }

  let position = root.end
  place(root)
  while (near.size || far.size) {
    const node = near.size ? near.pop() : far.pop()
    node.position = position
    position += node.end - node.start
    order.push(node)
    place(node)
  }
  return order
}

/**
 * The size of `start` and the targets it reaches with 16- and 24-bit
 * offsets, counting each once.
 */
function reachSize(start: TargetNode): number {
  const visit = ++visits
  const nodes = [start]
  start.visit = visit
  let size = 0
  // Visits the nodes pushed while iterating too
  for (const node of nodes) {
    size += node.end - node.start
    for (const { size: offsetSize, target } of node.edges) {
      if (offsetSize < 4 && target.visit !== visit) {
        target.visit = visit
        nodes.push(target)
      }
    }
  }
  return size
}

/** The offsets in `root` and `order` that don't fit. */
function findOverflows(root: TargetNode, order: TargetNode[]) {
  const overflows: { node: TargetNode; edge: Edge; offset: number }[] = []
  const check = (node: TargetNode) => {
    for (const edge of node.edges) {
      const offset = edge.target.position - node.position
      if (offset > MAX_OFFSET[edge.size]) {
        overflows.push({ node, edge, offset })
      }
    }
  }
  check(root)
  for (const node of order) check(node)
  return overflows
}

/**
 * Points the offsets that don't fit to copies of their targets, one for
 * each target, unless they're every offset to it. Returns whether any were.
 */
function separateShared(
  overflows: { edge: Edge }[],
  graph: TargetGraph,
): boolean {
  const byTarget = new Map<TargetNode, Edge[]>()
  for (const { edge } of overflows) {
    const edges = byTarget.get(edge.target)
    if (edges) edges.push(edge)
    else byTarget.set(edge.target, [edge])
  }

  let separated = false
  for (const [target, edges] of byTarget) {
    if (edges.length === target.parentCount) continue
    const copy = graph.copy(target)
    for (const edge of edges) edge.target = copy
    separated = true
  }
  return separated
}

/** The keys of the targets leading to `node`, by their first parents. */
function pathTo(node: TargetNode): unknown[] {
  const path: unknown[] = []
  for (let n: TargetNode | null = node; n?.parent; n = n.parent) {
    path.push(n.key)
  }
  return path.reverse()
}

/** A binary heap, popping the least item by `compare`. */
class Heap<T> {
  readonly #items: T[] = []
  readonly #compare: (a: T, b: T) => number

  constructor(compare: (a: T, b: T) => number) {
    this.#compare = compare
  }

  get size(): number {
    return this.#items.length
  }

  push(item: T) {
    const items = this.#items
    let i = items.push(item) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (this.#compare(item, items[parent]) >= 0) break
      items[i] = items[parent]
      i = parent
    }
    items[i] = item
  }

  pop(): T {
    const items = this.#items
    const top = items[0]
    const last = items.pop()!
    const n = items.length
    if (n === 0) return top
    let i = 0
    for (;;) {
      let child = 2 * i + 1
      if (child >= n) break
      if (child + 1 < n && this.#compare(items[child + 1], items[child]) < 0) {
        child++
      }
      if (this.#compare(items[child], last) >= 0) break
      items[i] = items[child]
      i = child
    }
    items[i] = last
    return top
  }
}
