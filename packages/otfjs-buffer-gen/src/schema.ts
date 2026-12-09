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
  /** A TypeScript type to use in place of `number`, like an enum. */
  tsType?: TsType
}

/** A named type, imported from a module relative to the generated file. */
export interface TsType {
  name: string
  from: string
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
  /**
   * A fixed count, an expression like an array count, `s.toEnd`, or
   * `s.leadingCount(type)`.
   */
  count: number | string | ToEnd | LeadingCount
  doc?: string
}

/** An array count stored just before the array's elements. */
export interface LeadingCount {
  kind: 'leadingCount'
  type: PrimitiveType
}

/**
 * The length in bytes of the struct containing the field, including what
 * its offsets point to. Readers can use it in counts; writers fill it in.
 */
export interface LengthDef {
  kind: 'length'
  type: 'u16' | 'u32'
}

/**
 * A field writers compute from the data rather than store, like cmap
 * format 4's `segCountX2`. `expr` is a JavaScript expression in which
 * `$name` is the struct's field `name`. Readers can use it in counts.
 */
export interface ComputedDef {
  kind: 'computed'
  type: PrimitiveType
  expr: string
}

/**
 * An array count for elements that each say whether another follows, like
 * glyf's composite components: elements are read while the last one has
 * `flag` set in its flags field `field`. Writers set the flag on every
 * element but the last, and clear it on the last.
 */
export interface WhileFlag {
  kind: 'whileFlag'
  field: string
  flag: string
}

/**
 * A field read and written by hand-written functions, for what the schema
 * can't describe, like glyf's point coordinates. The type `name`, and the
 * functions `read${name}` and `write${name}`, are imported from `from`, a
 * path relative to the generated file.
 *
 * The reader is called as `read${name}(r_, ...args)`, and the writer as
 * `write${name}(w_, value)`.
 */
export interface CustomDef {
  kind: 'custom'
  name: string
  from: string
  /**
   * Expressions passed to the reader after the `Reader`. Like array counts,
   * they can use earlier fields and args by name.
   */
  args: string[]
  /**
   * Whether the type's fields are part of the struct, rather than kept
   * under the field's name. The struct's interface extends the type, the
   * reader spreads what it returns into the struct, and the writer is given
   * the whole struct.
   */
  spread: boolean
  doc?: string
}

/**
 * A field present only when `cond` is true. `cond` is a JavaScript
 * expression in which `$name` is the struct's field `name`, which must come
 * before this one, or one of its args.
 *
 * When it's false, readers give an empty array or bytes for those, and
 * leave other fields out: they're optional in the interface. Writers write
 * nothing, and throw if the field isn't empty or left out. When it's true,
 * writers throw if a field other than an array or bytes is left out.
 */
export interface WhenDef {
  kind: 'when'
  cond: string
  field: Exclude<FieldDef, WhenDef>
}

/**
 * A field whose type depends on earlier fields, like glyf's component
 * arguments, which are bytes or words, signed or not, depending on flags.
 * The first case whose condition is true gives the type, or `otherwise`
 * if none is. Conditions are like `s.when`'s.
 */
export interface SelectDef {
  kind: 'select'
  cases: [cond: string, type: PrimitiveDef][]
  otherwise: PrimitiveDef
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
   * Values the struct needs that aren't stored in it. Top-level structs get
   * them from other tables, like hmtx's `numberOfHMetrics` from hhea: the
   * reader takes them as parameters, in this order, and array counts can
   * refer to them.
   *
   * Nested structs get them from the struct that uses them, through
   * `s.with`, like a ValueRecord's `valueFormat`. Their readers and writers
   * both take them, and counts and conditions can refer to them, as `$name`
   * in conditions. Writers prefix args they don't use with `_`.
   */
  args?: Record<string, PrimitiveDef | FlagsDef>
  /**
   * The args a nested struct is given where it's used, as expressions like
   * conditions, over the using struct's fields and args. Set by `s.with`.
   */
  passed?: Record<string, string>
}

export interface VersionedVariant {
  version: number
  struct: StructDef
}

/**
 * Structs that share a leading field, `version` or `format`, whose value
 * picks which struct follows.
 */
export interface VersionedDef {
  kind: 'versioned'
  name: string
  /**
   * The name of the leading field. A `version` is written as hex, and any
   * other field, like `format` or GPOS's `lookupType`, as a number.
   */
  field: string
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
   * expression refers to are kept, and written as given, unless they're
   * `s.computed` from the array, like `'glyphCount - 1'` with `glyphCount`
   * computed as `'$inputSequence.length + 1'`. Writers check that arrays
   * counted by an arg have that many elements.
   *
   * Expressions can also use the flags of a flags field, and the
   * conditional operator: `'flags.scaled ? 1 : 0'`.
   *
   * `s.leadingCount(type)` reads the count just before the elements, and
   * `s.whileFlag(field, flag)` reads elements until one doesn't have the
   * flag set.
   */
  count: string | ToEnd | LeadingCount | WhileFlag
  /**
   * Offsets as elements point to structs, like COLR's layer list, and are
   * relative to the table the array is in.
   */
  element: ArrayElement
}

export type ArrayElement = PrimitiveDef | FlagsDef | StructDef | OffsetDef

/**
 * What an offset points to. A custom target is read by its reader from
 * where the offset points, and written by its writer as a table.
 */
export type OffsetTarget =
  StructDef | VersionedDef | ArrayDef | BytesDef | CustomDef

/**
 * An offset to a struct, an array or a block of bytes. The struct's
 * interface holds the target itself, under the field's name.
 *
 * Offsets are relative to the start of the nearest struct that is a table:
 * the top-level struct, or a struct reached through an offset. Structs read
 * inline, like the elements of an array, aren't tables, so offsets in them
 * are relative to the table that contains them.
 */
export interface OffsetDef {
  kind: 'offset'
  type: 'u16' | 'u24' | 'u32'
  /** Given lazily to `s.offset*` for structs that point to themselves. */
  target: OffsetTarget
  /** Whether the offset can be 0, giving a null target. */
  nullable: boolean
  /**
   * A field in the same struct holding the target's length in bytes. Only
   * for targets that are bytes. Writers derive it from the target.
   */
  length?: string
  /**
   * Whether the target is laid out on its own, followed by everything it
   * points to, rather than with the rest of the table's targets. Its
   * targets aren't shared with the rest of the table. For subtables behind
   * 32-bit offsets, like GPOS's extension subtables, whose 16-bit offsets
   * must still reach their own targets.
   */
  separate: boolean
  doc?: string
}

export interface CustomOptions {
  args?: string[]
  spread?: boolean
  doc?: string
}

export interface OffsetOptions {
  nullable?: boolean
  length?: string
  separate?: boolean
  doc?: string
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

export interface MatchVariant {
  /** The value of the interface's `type` field for this variant. */
  tag: string
  /** When to read this variant, a condition on the leading field. */
  when: string
  /** The leading field's value, an expression over the variant's fields. */
  write: string
  struct: StructDef
}

/**
 * Structs that share a leading field, whose value picks which struct
 * follows, but by conditions rather than exact values, like glyf's
 * `numberOfContours`, which is negative for composite glyphs. Writers
 * derive the leading field, so it isn't kept; a `type` field holding the
 * variant's tag tells the variants apart instead.
 *
 * Variants' fields can use the leading field in counts. The writer writes
 * into the parent's writer, as `write${name}(w_, d_)`, since these are
 * usually records in a larger table.
 */
export interface MatchDef {
  kind: 'match'
  name: string
  /** The name of the leading field. */
  field: string
  type: PrimitiveType
  variants: MatchVariant[]
}

export interface MatchVariantOptions {
  /** A condition on the leading field, as `$name`. */
  when: string
  /** The leading field's value, an expression over the variant's fields. */
  write: string
  struct: StructDef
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
  | VersionedDef
  | ArrayDef
  | OffsetDef
  | LengthDef
  | ComputedDef
  | CustomDef
  | WhenDef
  | SelectDef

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

  /** An array count stored just before its elements. */
  leadingCount(type: PrimitiveDef): LeadingCount {
    return { kind: 'leadingCount', type: type.type }
  },

  length(type: PrimitiveDef): LengthDef {
    if (type.type !== 'u16' && type.type !== 'u32') {
      throw new Error(`s.length needs a u16 or u32, not ${type.type}`)
    }
    return { kind: 'length', type: type.type }
  },

  computed(type: PrimitiveDef, expr: string): ComputedDef {
    return { kind: 'computed', type: type.type, expr }
  },

  /**
   * An array count: elements are read while the last one read has `flag`
   * set in its flags field `field`. Writers derive the flag.
   */
  whileFlag(field: string, flag: string): WhileFlag {
    return { kind: 'whileFlag', field, flag }
  },

  /**
   * A field read and written by `read${name}` and `write${name}`, imported
   * with the type `name` from `from`. See `CustomDef`.
   */
  custom(
    name: string,
    from: string,
    { args = [], spread = false, doc }: CustomOptions = {},
  ): CustomDef {
    return { kind: 'custom', name, from, args, spread, doc }
  },

  /** A field present only when `cond` is true. See `WhenDef`. */
  when(cond: string, field: Exclude<FieldDef, WhenDef>): WhenDef {
    return { kind: 'when', cond, field }
  },

  /**
   * A field whose type is the first of `cases` whose condition is true, or
   * `otherwise`. See `SelectDef`.
   */
  select(
    cases: Record<string, PrimitiveDef>,
    otherwise: PrimitiveDef,
    doc?: string,
  ): SelectDef {
    return { kind: 'select', cases: Object.entries(cases), otherwise, doc }
  },

  bytes(count: number | string | ToEnd | LeadingCount, doc?: string): BytesDef {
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

  /**
   * A field typed as `name`, imported from `from`, a path relative to the
   * generated file. For enums, like cmap's `PlatformId`.
   */
  typed(type: PrimitiveDef, name: string, from: string): PrimitiveDef {
    return { ...type, tsType: { name, from } }
  },

  struct(
    name: string,
    fields: Record<string, FieldDef>,
    options?: { args?: Record<string, PrimitiveDef | FlagsDef> },
  ): StructDef {
    return { kind: 'struct', name, fields, ...options }
  },

  /**
   * `struct`, given its args where it's used, as expressions over the
   * using struct's fields and args: `s.with(ValueRecord, { valueFormat:
   * '$valueFormat1' })`. See `StructDef.args`.
   */
  with(struct: StructDef, passed: Record<string, string>): StructDef {
    return { ...struct, passed }
  },

  flags(
    name: string,
    type: PrimitiveDef,
    bits: Record<string, FlagBits>,
  ): FlagsDef {
    return { kind: 'flags', name, type: type.type, bits }
  },

  array(
    count: string | ToEnd | LeadingCount | WhileFlag,
    element: ArrayElement,
  ): ArrayDef {
    return { kind: 'array', count, element }
  },

  /**
   * An offset to `target`. Pass a function returning the target for one
   * that isn't defined yet, like a paint pointing to other paints.
   */
  offset16(
    target: OffsetTarget | (() => OffsetTarget),
    options?: OffsetOptions,
  ): OffsetDef {
    return offset('u16', target, options)
  },

  offset24(
    target: OffsetTarget | (() => OffsetTarget),
    options?: OffsetOptions,
  ): OffsetDef {
    return offset('u24', target, options)
  },

  offset32(
    target: OffsetTarget | (() => OffsetTarget),
    options?: OffsetOptions,
  ): OffsetDef {
    return offset('u32', target, options)
  },

  whole(name: string, field: ArrayDef | BytesDef, doc?: string): WholeDef {
    return { kind: 'whole', name, field, doc }
  },

  versioned(
    name: string,
    type: PrimitiveDef,
    variants: Record<number, StructDef>,
  ): VersionedDef {
    return versioned('version', name, type, variants)
  },

  /**
   * Like `versioned`, dispatching on a leading `format` field, or the field
   * named `field`, like GPOS's `lookupType`.
   */
  format(
    name: string,
    type: PrimitiveDef,
    variants: Record<number, StructDef>,
    { field = 'format' }: { field?: string } = {},
  ): VersionedDef {
    return versioned(field, name, type, variants)
  },

  /**
   * Like `format`, dispatching on the leading field `field` by conditions.
   * Variants are keyed by their tag. See `MatchDef`.
   */
  match(
    name: string,
    field: string,
    type: PrimitiveDef,
    variants: Record<string, MatchVariantOptions>,
  ): MatchDef {
    return {
      kind: 'match',
      name,
      field,
      type: type.type,
      variants: Object.entries(variants).map(([tag, v]) => ({ tag, ...v })),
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

function offset(
  type: OffsetDef['type'],
  target: OffsetTarget | (() => OffsetTarget),
  { nullable = false, length, separate = false, doc }: OffsetOptions = {},
): OffsetDef {
  return {
    kind: 'offset',
    type,
    // A function is called when the generator first reads the target, so a
    // struct can point to one defined after it, or to itself
    get target() {
      return typeof target === 'function' ? target() : target
    },
    nullable,
    length,
    separate,
    doc,
  }
}

function versioned(
  field: VersionedDef['field'],
  name: string,
  type: PrimitiveDef,
  variants: Record<number, StructDef>,
): VersionedDef {
  return {
    kind: 'versioned',
    name,
    field,
    versionType: type.type,
    variants: Object.entries(variants).map(([k, struct]) => ({
      version: Number(k),
      struct,
    })),
  }
}
