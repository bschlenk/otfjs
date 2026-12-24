export function assert(condition: boolean, msg: string): asserts condition {
  if (!condition) throw new Error(msg)
}

/** Restrict `val` to the inclusive range `[min, max]`. */
export function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val))
}

export function getAlignPadding(length: number, align: number) {
  return (align - (length % align)) % align
}

export function computeChecksum(table: Uint8Array) {
  const view = asDataView(table)
  let checksum = 0
  let n = table.byteLength
  const remainder = n % 4
  n -= remainder
  for (let i = 0; i < n; i += 4) {
    checksum = (checksum + view.getUint32(i)) >>> 0
  }
  if (remainder) {
    const b = new Uint8Array(4)
    b.set(asUint8Array(table, n, remainder))
    checksum = (checksum + new DataView(b.buffer).getUint32(0)) >>> 0
  }
  return checksum
}

export function asDataView(
  data: ArrayBufferLike | ArrayBufferView | DataView,
  offset = 0,
  length?: number,
): DataView {
  return ArrayBuffer.isView(data) ?
      new DataView(
        data.buffer,
        data.byteOffset + offset,
        length ?? data.byteLength - offset,
      )
    : new DataView(data, offset, length)
}

export function asUint8Array(
  data: ArrayBufferLike | ArrayBufferView | DataView,
  offset = 0,
  length?: number,
): Uint8Array {
  return ArrayBuffer.isView(data) ?
      new Uint8Array(
        data.buffer,
        data.byteOffset + offset,
        length ?? data.byteLength - offset,
      )
    : new Uint8Array(data, offset, length)
}

/** Return a copy of `data` after applying `edit` to a DataView over it. */
export function copyWithEdits(
  data: Uint8Array,
  edit: (view: DataView) => void,
): Uint8Array {
  const copy = new Uint8Array(data)
  edit(asDataView(copy))
  return copy
}

/** Join byte arrays end to end into a new array. */
export function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
  let length = 0
  for (const p of parts) length += p.length

  const out = new Uint8Array(length)
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}

/**
 * `n` as lowercase hex, like `0x0001`, padded to `bytes` bytes. A negative
 * `n` is shown as its two's complement in that many bytes, like `0xff00`
 * for -256 in 2 bytes.
 */
export function toHex(n: number, bytes = 4) {
  const value = n < 0 ? n + 2 ** (bytes * 8) : n
  return `0x${value.toString(16).padStart(bytes * 2, '0')}`
}
