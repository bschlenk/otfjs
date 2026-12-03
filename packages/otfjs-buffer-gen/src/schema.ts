export type PrimitiveType =
  | 'u8'
  | 'i8'
  | 'u16'
  | 'i16'
  | 'u24'
  | 'u32'
  | 'i32'
  | 'i64'
  | 'f2dot14'
  | 'f16dot16'
  | 'tag'
  | 'Date'

export interface PrimitiveDef {
  kind: 'primitive'
  type: PrimitiveType
  doc?: string
  /**
   * The value writers use when the field is omitted. The field is still
   * read, and kept, like any other.
   */
  default?: number | bigint | string
}

export interface ReservedDef {
  kind: 'reserved'
  bytes: number
}

export interface FixedDef {
  kind: 'fixed'
  type: PrimitiveType
  value: number | bigint | string
}

/** A count that runs to the end of the data being read. */
export interface ToEnd {
  kind: 'toEnd'
}

export interface BytesDef {
  kind: 'bytes'
  count: number | ToEnd
  doc?: string
}

/**
 * A flag is either a single bit, giving a boolean field, or a
 * `[startBit, width]` range, giving a numeric field.
 */
export type FlagBits = number | [start: number, width: number]

export interface FlagsDef {
  kind: 'flags'
  name: string
  type: PrimitiveType
  bits: Record<string, FlagBits>
}

export interface StructDef {
  kind: 'struct'
  name: string
  fields: Record<string, FieldDef>
  /**
   * Values the reader needs that aren't stored in the struct, usually from
   * other tables, like hmtx's `numberOfHMetrics` from hhea. The reader takes
   * them as parameters, in this order, and array counts can refer to them.
   * Only supported in top-level structs.
   */
  args?: Record<string, PrimitiveDef>
}

export interface VersionedVariant {
  version: number
  struct: StructDef
}

export interface VersionedDef {
  kind: 'versioned'
  name: string
  versionType: PrimitiveType
  variants: VersionedVariant[]
}

export interface ArrayDef {
  kind: 'array'
  /**
   * How many elements to read: the name of an earlier field or of an arg,
   * an arithmetic expression over them (`'numGlyphs - numberOfHMetrics'`),
   * or `s.toEnd`.
   *
   * A count that is just the name of a field is left out of the struct's
   * interface, and writers write the array's length in its place. Fields an
   * expression refers to are kept, and written as given.
   */
  count: string | ToEnd
  element: PrimitiveDef | FlagsDef | StructDef
}

/**
 * Names an array or block of bytes that makes up a whole table, like cvt's
 * array of i16s, so the table is the array itself rather than a struct
 * with one field.
 */
export interface WholeDef {
  kind: 'whole'
  name: string
  field: ArrayDef | BytesDef
  doc?: string
}

export interface AdditiveTier {
  minVersion: number
  fields: Record<string, FieldDef>
}

export interface AdditiveDef {
  kind: 'additive'
  name: string
  versionType: PrimitiveType
  tiers: AdditiveTier[]
}

export type FieldDef =
  | PrimitiveDef
  | ReservedDef
  | FixedDef
  | BytesDef
  | FlagsDef
  | StructDef
  | ArrayDef

function prim(type: PrimitiveType) {
  return (doc?: string): PrimitiveDef => ({ kind: 'primitive', type, doc })
}

export const s = {
  u8: prim('u8'),
  i8: prim('i8'),
  u16: prim('u16'),
  i16: prim('i16'),
  u24: prim('u24'),
  u32: prim('u32'),
  i32: prim('i32'),
  i64: prim('i64'),
  f2dot14: prim('f2dot14'),
  f16dot16: prim('f16dot16'),
  tag: prim('tag'),
  date: prim('Date'),

  /** Use as a count to read to the end of the table. */
  toEnd: { kind: 'toEnd' } as ToEnd,

  bytes(count: number | ToEnd, doc?: string): BytesDef {
    return { kind: 'bytes', count, doc }
  },

  reserved(bytes: number): ReservedDef {
    return { kind: 'reserved', bytes }
  },

  fixed(type: PrimitiveDef, value: number | bigint | string): FixedDef {
    return { kind: 'fixed', type: type.type, value }
  },

  /**
   * A field writers can omit, to write `value`. Unlike `fixed`, the field is
   * read into the struct as is, so fonts with other values still load and
   * round-trip. Only supported in plain structs.
   */
  withDefault(
    type: PrimitiveDef,
    value: number | bigint | string,
  ): PrimitiveDef {
    return { ...type, default: value }
  },

  struct(
    name: string,
    fields: Record<string, FieldDef>,
    options?: { args?: Record<string, PrimitiveDef> },
  ): StructDef {
    return { kind: 'struct', name, fields, ...options }
  },

  flags(
    name: string,
    type: PrimitiveDef,
    bits: Record<string, FlagBits>,
  ): FlagsDef {
    return { kind: 'flags', name, type: type.type, bits }
  },

  array(
    count: string | ToEnd,
    element: PrimitiveDef | FlagsDef | StructDef,
  ): ArrayDef {
    return { kind: 'array', count, element }
  },

  whole(name: string, field: ArrayDef | BytesDef, doc?: string): WholeDef {
    return { kind: 'whole', name, field, doc }
  },

  versioned(
    name: string,
    type: PrimitiveDef,
    variants: Record<number, StructDef>,
  ): VersionedDef {
    return {
      kind: 'versioned',
      name,
      versionType: type.type,
      variants: Object.entries(variants).map(([k, struct]) => ({
        version: Number(k),
        struct,
      })),
    }
  },

  additive(
    name: string,
    type: PrimitiveDef,
    tiers: Record<number, Record<string, FieldDef>>,
  ): AdditiveDef {
    return {
      kind: 'additive',
      name,
      versionType: type.type,
      tiers: Object.entries(tiers)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([minVersion, fields]) => ({
          minVersion: Number(minVersion),
          fields,
        })),
    }
  },
}
