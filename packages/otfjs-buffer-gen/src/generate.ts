import type {
  AdditiveDef,
  AdditiveTier,
  ArrayDef,
  BytesDef,
  FieldDef,
  FlagsDef,
  OffsetDef,
  PrimitiveDef,
  PrimitiveType,
  StructDef,
  VersionedDef,
  VersionedVariant,
  WholeDef,
} from './schema.js'

/**
 * Generates the TypeScript for one schema module: interfaces, readers and
 * writers for every schema value it exports. Returns null if the module
 * exports none.
 */
export function generate(
  module: Record<string, unknown>,
  sourceFile: string,
): string | null {
  const flagsDefs: FlagsDef[] = []
  const structDefs: StructDef[] = []
  const versionedDefs: VersionedDef[] = []
  const additiveDefs: AdditiveDef[] = []
  const wholeDefs: WholeDef[] = []
  const seen = new Set<string>()

  for (const value of Object.values(module)) {
    if (!isSchemaValue(value) || seen.has(value.name)) continue
    seen.add(value.name)
    if (value.kind === 'flags') flagsDefs.push(value)
    else if (value.kind === 'struct') structDefs.push(value)
    else if (value.kind === 'versioned') versionedDefs.push(value)
    else if (value.kind === 'additive') additiveDefs.push(value)
    else wholeDefs.push(value)
  }

  // Also collect the flags, structs and versioned structs that fields use,
  // whether or not the module exports them. Those used by other structs are
  // written into their parent's writer, so they're generated differently,
  // and after the structs that use them.
  const nested: (StructDef | VersionedDef)[] = []
  const nestedNames = new Set<string>()
  const visit = (fields: Record<string, FieldDef>) => {
    for (const field of Object.values(fields)) {
      const type = innerType(field)
      if (type.kind === 'flags' && !seen.has(type.name)) {
        seen.add(type.name)
        flagsDefs.push(type)
      } else if (type.kind === 'struct' && !nestedNames.has(type.name)) {
        nestedNames.add(type.name)
        nested.push(type)
        visit(type.fields)
      } else if (type.kind === 'versioned' && !nestedNames.has(type.name)) {
        nestedNames.add(type.name)
        nested.push(type)
        for (const variant of type.variants) visit(variant.struct.fields)
      }
    }
  }
  for (const def of structDefs) visit(def.fields)
  for (const def of versionedDefs) {
    for (const variant of def.variants) visit(variant.struct.fields)
  }
  for (const def of additiveDefs) {
    for (const tier of def.tiers) visit(tier.fields)
  }
  for (const def of wholeDefs) visit({ [def.name]: def.field })

  const topLevelStructs = structDefs.filter((d) => !nestedNames.has(d.name))
  const topLevelVersioned = versionedDefs.filter(
    (d) => !nestedNames.has(d.name),
  )

  if (
    flagsDefs.length === 0 &&
    structDefs.length === 0 &&
    versionedDefs.length === 0 &&
    additiveDefs.length === 0 &&
    wholeDefs.length === 0
  ) {
    return null
  }

  const blocks: string[] = []

  for (const def of flagsDefs) {
    blocks.push(genFlagsClass(def), genFlagsReader(def))
  }

  for (const def of topLevelStructs) {
    blocks.push(
      genStructInterface(def),
      genStructReader(def),
      genStructWriter(def),
    )
  }

  for (const def of wholeDefs) {
    blocks.push(genWholeCode(def))
  }

  for (const def of topLevelVersioned) {
    blocks.push(genVersionedCode(def, false))
  }

  for (const def of additiveDefs) {
    blocks.push(genAdditiveCode(def))
  }

  for (const def of nested) {
    if (def.kind === 'versioned') {
      blocks.push(genVersionedCode(def, true))
    } else {
      blocks.push(
        genStructInterface(def),
        genStructReader(def),
        genNestedStructWriter(def),
      )
    }
  }

  const body = blocks.join('\n\n')
  // flags-only schemas don't construct a Writer
  const imports =
    body.includes('new Writer(') ? 'type Reader, Writer' : 'type Reader'

  return (
    generatedHeader(sourceFile) +
    `import { ${imports} } from '@otfjs/buffer'\n` +
    genTypeImports([
      ...structDefs.map((d) => d.fields),
      ...versionedDefs.flatMap((d) => d.variants.map((v) => v.struct.fields)),
      ...additiveDefs.flatMap((d) => d.tiers.map((t) => t.fields)),
      ...wholeDefs.map((d) => ({ [d.name]: d.field })),
      ...nested.flatMap((d) =>
        d.kind === 'struct' ?
          [d.fields]
        : d.variants.map((v) => v.struct.fields),
      ),
    ]) +
    `\n` +
    body +
    `\n`
  )
}

/** Imports for the types `s.typed` fields use. */
function genTypeImports(fieldSets: Record<string, FieldDef>[]) {
  const byModule = new Map<string, Set<string>>()
  for (const fields of fieldSets) {
    for (const field of Object.values(fields)) {
      const type = innerType(field)
      if (type.kind !== 'primitive' || !type.tsType) continue
      const { name, from } = type.tsType
      if (!byModule.has(from)) byModule.set(from, new Set())
      byModule.get(from)!.add(name)
    }
  }
  return [...byModule]
    .map(
      ([from, names]) =>
        `import type { ${[...names].join(', ')} } from '${from}'\n`,
    )
    .join('')
}

function generatedHeader(sourceFile: string) {
  return `\
// This file is auto-generated from ${sourceFile}.
// Run \`pnpm generate\` to regenerate. Do not edit manually.
`
}

// ---- Type guards ------------------------------------------------------------

function isSchemaValue(
  v: unknown,
): v is StructDef | FlagsDef | VersionedDef | AdditiveDef | WholeDef {
  return (
    typeof v === 'object' &&
    v !== null &&
    'kind' in v &&
    'name' in v &&
    ((v as { kind: unknown }).kind === 'struct' ||
      (v as { kind: unknown }).kind === 'flags' ||
      (v as { kind: unknown }).kind === 'versioned' ||
      (v as { kind: unknown }).kind === 'additive' ||
      (v as { kind: unknown }).kind === 'whole')
  )
}

// ---- Flags generation -------------------------------------------------------

/**
 * Flags are generated as a class wrapping the raw number. Reading only
 * stores the number; each flag is a getter/setter over its bits. `value`
 * keeps every bit, including reserved ones, so read-then-write round
 * trips exactly.
 */
function genFlagsClass(def: FlagsDef) {
  const n = def.type === 'u32' || def.type === 'i32' ? ' >>> 0' : ''
  const accessors = Object.entries(def.bits).map(([name, bits]) => {
    if (Array.isArray(bits)) {
      const [start, width] = bits
      const m = mask(width)
      return `\
  get ${name}(): number {
    return (this.value >> ${start}) & ${m}
  }

  set ${name}(n: number) {
    this.value = ((this.value & ~(${m} << ${start})) | ((n & ${m}) << ${start}))${n}
  }`
    }
    const bit = `0x${(2 ** bits).toString(16)}`
    return `\
  get ${name}(): boolean {
    return (this.value & ${bit}) !== 0
  }

  set ${name}(on: boolean) {
    this.value = (on ? this.value | ${bit} : this.value & ~${bit})${n}
  }`
  })
  const json = Object.keys(def.bits)
    .map((name) => `      ${name}: this.${name},`)
    .join('\n')
  return `\
export class ${def.name} {
  value: number

  constructor(value = 0) {
    this.value = value
  }

${accessors.join('\n\n')}

  toJSON() {
    return {
      value: this.value,
${json}
    }
  }
}`
}

function genFlagsReader(def: FlagsDef) {
  return `\
export function read${def.name}(r_: Reader): ${def.name} {
  return new ${def.name}(r_.${typeToFn(def.type)}())
}`
}

function mask(width: number) {
  return `0x${((1 << width) - 1).toString(16)}`
}

// ---- Struct generation ------------------------------------------------------

/**
 * Fields that writers derive from other fields: counts of arrays, and
 * lengths of offset targets. They're left out of the interface. Maps each
 * to the expression writers write.
 *
 * A count is derived only if it's just the name of the field, and from the
 * first array it counts that can't be null.
 */
function getDerivedFields(fields: Record<string, FieldDef>) {
  const derived = new Map<string, string>()
  const add = (fieldName: string, ref: string) => {
    if (Object.hasOwn(fields, fieldName) && !derived.has(fieldName)) {
      derived.set(fieldName, `${ref}.length`)
    }
  }
  for (const [name, field] of Object.entries(fields)) {
    if (field.kind === 'array' && typeof field.count === 'string') {
      add(field.count, `d_.${name}`)
    }
    if (field.kind === 'computed') {
      derived.set(name, field.expr.replace(/\$(\w+)/g, 'd_.$1'))
    }
    if (field.kind !== 'offset') continue
    if (field.length) add(field.length, `d_.${name}`)
    const { target } = field
    if (
      target.kind === 'array' &&
      typeof target.count === 'string' &&
      !field.nullable
    ) {
      add(target.count, `d_.${name}`)
    }
  }
  return derived
}

/**
 * Checks that every array count only uses args and primitive fields that
 * come before the array. `fields` must be in the order they're read.
 */
function validateCounts(
  name: string,
  fields: Record<string, FieldDef>,
  args: Record<string, PrimitiveDef> = {},
) {
  const fieldNames = Object.keys(fields)
  const checkField = (where: string, id: string, before?: string) => {
    const idx = fieldNames.indexOf(id)
    if (idx === -1) throw new Error(`${where}: count field '${id}' not found`)
    if (before !== undefined && idx >= fieldNames.indexOf(before)) {
      throw new Error(
        `${where}: count field '${id}' must come before the array`,
      )
    }
    if (!COUNT_KINDS.has(fields[id].kind)) {
      throw new Error(`${where}: count field '${id}' must be a primitive`)
    }
  }
  const checkCount = (where: string, count: string, before?: string) => {
    if (!/^[\w\s+\-*/()]+$/.test(count)) {
      throw new Error(`${where}: invalid count '${count}'`)
    }
    for (const [id] of count.matchAll(/[A-Za-z_]\w*/g)) {
      if (!Object.hasOwn(args, id)) checkField(where, id, before)
    }
  }

  for (const [fieldName, field] of Object.entries(fields)) {
    const where = `${name}.${fieldName}`
    if (field.kind === 'array' && typeof field.count === 'string') {
      checkCount(where, field.count, fieldName)
    }
    if (field.kind === 'bytes' && typeof field.count === 'string') {
      checkCount(where, field.count, fieldName)
    }
    if (field.kind === 'computed') {
      for (const [, id] of field.expr.matchAll(/\$(\w+)/g)) {
        if (!Object.hasOwn(fields, id)) {
          throw new Error(`${where}: field '${id}' not found`)
        }
      }
    }
    if (field.kind !== 'offset') continue
    // Offsets are followed after the whole struct is read, so their counts
    // and lengths can come from fields anywhere in it.
    const { target } = field
    if (target.kind === 'array') {
      if (isToEnd(target.count)) {
        throw new Error(`${where}: an offset's array needs a count`)
      }
      if (typeof target.count === 'string') checkCount(where, target.count)
    }
    if (field.length !== undefined) {
      if (target.kind !== 'bytes') {
        throw new Error(`${where}: only offsets to bytes can have a length`)
      }
      checkField(where, field.length)
    }
  }
}

/** Field kinds that counts and lengths can refer to. */
const COUNT_KINDS = new Set<FieldDef['kind']>([
  'primitive',
  'length',
  'computed',
])

function isToEnd(count: ArrayDef['count']) {
  return typeof count !== 'string' && count.kind === 'toEnd'
}

/** Fields that counts and lengths refer to, which readers must keep. */
function getReferencedFields(fields: Record<string, FieldDef>) {
  const counts: string[] = []
  for (const field of Object.values(fields)) {
    const target = field.kind === 'offset' ? field.target : field
    if (
      (target.kind === 'array' || target.kind === 'bytes') &&
      typeof target.count === 'string'
    ) {
      counts.push(target.count)
    }
    if (field.kind === 'offset' && field.length) counts.push(field.length)
  }
  return new Set(
    counts.flatMap((c) => [...c.matchAll(/[A-Za-z_]\w*/g)].map(([id]) => id)),
  )
}

function genStructInterface(def: StructDef) {
  validateCounts(def.name, def.fields, def.args)
  const iface = `export interface ${def.name} {\n${genInterfaceFields(def.fields)}\n}`
  return hasDefaults(def.fields) ?
      `${iface}\n\n${genInitInterface(def)}`
    : iface
}

/**
 * The writer's input: the struct, with fields that have a default optional.
 */
function genInitInterface(def: StructDef) {
  const defaulted = Object.entries(def.fields).filter(
    (entry): entry is [string, PrimitiveDef] => isDefaulted(entry[1]),
  )
  const omitted = defaulted.map(([name]) => `'${name}'`).join(' | ')
  const fields = defaulted
    .map(([name, field]) => {
      const doc = field.doc ? `${field.doc}. ` : ''
      return `  /** ${doc}Defaults to ${formatValue(field.default!)}. */\n  ${name}?: ${fieldToTs(field)}`
    })
    .join('\n')
  return `\
/** {@link ${def.name}} for \`write${def.name}\`, which fills in defaults. */
export interface ${def.name}Init extends Omit<${def.name}, ${omitted}> {
${fields}
}`
}

function isDefaulted(field: FieldDef): field is PrimitiveDef {
  return field.kind === 'primitive' && field.default !== undefined
}

function hasDefaults(fields: Record<string, FieldDef>) {
  return Object.values(fields).some(isDefaulted)
}

/** Defaults are only generated for plain structs so far. */
function assertNoDefaults(name: string, fields: Record<string, FieldDef>) {
  if (hasDefaults(fields)) {
    throw new Error(`${name}: withDefault is only supported in plain structs`)
  }
}

function genStructReader(def: StructDef) {
  const params = Object.entries(def.args ?? {})
    .map(([name, arg]) => `, ${name}: ${primitiveToTs(arg.type)}`)
    .join('')

  return `\
export function read${def.name}(r_: Reader${params}): ${def.name} {
${genReadLines(def.fields, '  ').join('\n')}

  return {
${genReturnFields(def.fields, '    ')}
  }
}`
}

/** The interface's fields: everything the reader keeps. */
function genInterfaceFields(fields: Record<string, FieldDef>) {
  return keptFields(fields)
    .map(([name, field]) => {
      const doc = 'doc' in field && field.doc ? `  /** ${field.doc} */\n` : ''
      return `${doc}  ${name}: ${fieldToTs(field)}`
    })
    .join('\n')
}

/** Reads each field into a local named after it. */
function genReadLines(fields: Record<string, FieldDef>, indent: string) {
  const referenced = getReferencedFields(fields)
  const lines = Object.entries(fields).map(([name, field]) => {
    if (field.kind === 'reserved') return `${indent}r_.skip(${field.bytes})`
    // Lengths and computed fields are only kept to read counts with
    if (
      (field.kind === 'length' || field.kind === 'computed') &&
      !referenced.has(name)
    ) {
      return `${indent}r_.skip(${primitiveSize(field.type)})`
    }
    if (field.kind === 'fixed') {
      const val = formatValue(field.value)
      return `${indent}if (r_.${typeToFn(field.type)}() !== ${val}) throw new Error('${name}: expected ${val}')`
    }
    if (field.kind === 'offset') {
      return `${indent}const ${name}Offset = r_.${field.type}()`
    }
    return `${indent}const ${name} = ${genFieldReadExpr(field)}`
  })
  // Follow offsets once the struct is read, so counts and lengths can come
  // after them
  for (const [name, field] of Object.entries(fields)) {
    if (field.kind !== 'offset') continue
    const target = genOffsetTargetRead(field, `${name}Offset`)
    lines.push(
      field.nullable ?
        `${indent}const ${name} = ${name}Offset ? ${target} : null`
      : `${indent}const ${name} = ${target}`,
    )
  }
  return mergeSkips(lines)
}

function genOffsetTargetRead(field: OffsetDef, offset: string) {
  const { target } = field
  // Offsets to the same struct give the same object
  if (target.kind === 'struct' || target.kind === 'versioned') {
    return `r_.follow(${offset}, read${target.name})`
  }
  if (target.kind === 'array') {
    if (typeof target.count === 'string') {
      return `r_.subtable(${offset}).array(${target.count}, ${genArrayElementReader(target)})`
    }
    return `((r_: Reader) => ${genArrayReadExpr(target)})(r_.subtable(${offset}))`
  }
  if (field.length !== undefined) {
    return `r_.subtable(${offset}, ${field.length}).u8Array()`
  }
  const count = typeof target.count === 'number' ? target.count : ''
  return `r_.subtable(${offset}).u8Array(${count})`
}

function genReturnFields(fields: Record<string, FieldDef>, indent: string) {
  return keptFields(fields)
    .map(([name]) => `${indent}${name},`)
    .join('\n')
}

/**
 * The fields the reader keeps. Reserved and fixed fields aren't, and
 * neither are counts, which writers derive.
 */
function keptFields(fields: Record<string, FieldDef>) {
  const derived = getDerivedFields(fields)
  return Object.entries(fields).filter(
    ([name, field]) =>
      field.kind !== 'reserved' &&
      field.kind !== 'fixed' &&
      field.kind !== 'length' &&
      !derived.has(name),
  )
}

/** Reads any field but reserved and fixed ones, which aren't kept. */
function genFieldReadExpr(field: FieldDef): string {
  if (field.kind === 'bytes') return genBytesReadExpr(field)
  if (field.kind === 'array') return genArrayReadExpr(field)
  if (field.kind === 'flags') return `read${field.name}(r_)`
  if (field.kind === 'struct') return `read${field.name}(r_)`
  return `r_.${typeToFn((field as { type: PrimitiveType }).type)}()`
}

function genArrayReadExpr(field: ArrayDef): string {
  const { count, element } = field
  let n: string
  if (typeof count === 'string') {
    n = count
  } else if (count.kind === 'leadingCount') {
    n = `r_.${typeToFn(count.type)}()`
  } else {
    const size = elementSize(element)
    if (size === null) {
      throw new Error(
        `s.toEnd needs elements of a fixed size, but ${element.kind === 'struct' ? element.name : 'the element'} varies`,
      )
    }
    n = countToEnd(size)
  }
  return `r_.array(${n}, ${genArrayElementReader(field)})`
}

function genBytesReadExpr(field: BytesDef): string {
  const { count } = field
  return typeof count === 'object' ? `r_.u8Array()` : `r_.u8Array(${count})`
}

/** The number of elements of `size` bytes left in the reader. */
function countToEnd(size: number): string {
  if (size === 1) return 'r_.remaining'
  return `Math.floor(r_.remaining / ${size})`
}

function genArrayElementReader(field: ArrayDef): string {
  const { element } = field
  if (element.kind === 'primitive') {
    return `(r_) => r_.${typeToFn(element.type)}()`
  }
  if (element.kind === 'flags') return `read${element.name}`
  return `read${element.name}`
}

function genStructWriter(def: StructDef) {
  const input = hasDefaults(def.fields) ? `${def.name}Init` : def.name
  const fields = def.fields
  const lines = genStructWrite(fields, '  ', true)
  const gap = hasOffsets(fields) || hasLength(fields) ? '' : '\n'
  return `\
export function write${def.name}(d_: ${input}): Uint8Array {
  const w_ = ${genWriterInit(fields, 0)}
${gap}${lines.join('\n')}
${gap}  return w_.toBuffer()
}`
}

/**
 * The lines that write a struct's fields, after `lead` if given, like a
 * version. A table's fields are wrapped in `w_.table`, so its offsets are
 * relative to its start. Structs with a length are tables too, so their
 * length can include their offsets' targets, and it's filled in last.
 */
function genStructWrite(
  fields: Record<string, FieldDef>,
  indent: string,
  isTable: boolean,
  lead?: string,
): string[] {
  const length = Object.entries(fields).find(([, f]) => f.kind === 'length')
  const genLines = (indent: string) => [
    ...(lead ? [`${indent}${lead}`] : []),
    ...genWriteLines(fields, indent),
  ]

  const lines =
    (isTable || length) && hasOffsets(fields) ?
      [`${indent}w_.table(() => {`, ...genLines(indent + '  '), `${indent}})`]
    : genLines(indent)
  if (!length) return lines

  const [name, field] = length as [string, { type: 'u16' | 'u32' }]
  const at = lengthPosition(fields, name, lead ? primitiveSize(LEAD_TYPE) : 0)
  return [
    `${indent}const start_ = w_.offset`,
    ...lines,
    `${indent}const length_ = w_.offset - start_`,
    `${indent}w_.at(start_ + ${at}, () => w_.${field.type}(length_))`,
  ]
}

/**
 * Leading version and format fields are all u16s so far. Used to place
 * the length field of a versioned struct.
 */
const LEAD_TYPE: PrimitiveType = 'u16'

function hasLength(fields: Record<string, FieldDef>) {
  return Object.values(fields).some((f) => f.kind === 'length')
}

/** Where the length field is, which must follow only fixed-size fields. */
function lengthPosition(
  fields: Record<string, FieldDef>,
  name: string,
  leadSize: number,
) {
  let at = leadSize
  for (const [fieldName, field] of Object.entries(fields)) {
    if (fieldName === name) return at
    const size = fieldSize(field)
    if (
      field.kind === 'array' ||
      field.kind === 'struct' ||
      (field.kind === 'bytes' && typeof field.count !== 'number')
    ) {
      throw new Error(`${name}: a length must follow fixed-size fields`)
    }
    at += size
  }
  throw new Error(`${name}: not found`)
}

function genWriterInit(fields: Record<string, FieldDef>, baseSize: number) {
  // The size of offset targets isn't known up front
  const size = hasOffsets(fields) ? null : computeWriterSize(fields, baseSize)
  return size === null ? `new Writer()` : `new Writer(${size})`
}

/**
 * Whether writing these fields writes offsets into the current table,
 * including from structs read inline. Offset targets are tables of their
 * own, so their offsets don't count.
 */
function hasOffsets(fields: Record<string, FieldDef>): boolean {
  return Object.values(fields).some((field) => {
    if (field.kind === 'offset') return true
    if (field.kind === 'struct') return hasOffsets(field.fields)
    if (field.kind === 'array' && field.element.kind === 'struct') {
      return hasOffsets(field.element.fields)
    }
    return false
  })
}

/**
 * Structs inside other structs write into their parent's writer instead of
 * returning their own buffer.
 */
function genNestedStructWriter(def: StructDef) {
  if (def.args) {
    throw new Error(`${def.name}: args are only supported in top-level structs`)
  }
  assertNoDefaults(def.name, def.fields)
  return `\
export function write${def.name}(w_: Writer, d_: ${def.name}): void {
${genStructWrite(def.fields, '  ', false).join('\n')}
}`
}

/** Writes each field of `d`. */
function genWriteLines(fields: Record<string, FieldDef>, indent: string) {
  const derived = getDerivedFields(fields)
  const lines = Object.entries(fields).map(([name, field]) => {
    if (field.kind === 'reserved') return `${indent}w_.skip(${field.bytes})`
    if (field.kind === 'bytes') return `${indent}w_.buffer(d_.${name})`
    if (field.kind === 'fixed') {
      return `${indent}w_.${typeToFn(field.type)}(${formatValue(field.value)})`
    }
    if (field.kind === 'array') {
      return genArrayWrite(field, `d_.${name}`, indent)
    }
    if (field.kind === 'flags') {
      return `${indent}w_.${typeToFn(field.type)}(d_.${name}.value)`
    }
    if (field.kind === 'struct') {
      return `${indent}write${field.name}(w_, d_.${name})`
    }
    if (field.kind === 'offset') return genOffsetWrite(field, name, indent)
    // Filled in once the struct is written
    if (field.kind === 'length') {
      return `${indent}w_.skip(${primitiveSize(field.type)})`
    }
    const value = derived.get(name)
    if (value !== undefined) {
      return `${indent}w_.${typeToFn(field.type)}(${value})`
    }
    if (field.kind === 'computed') {
      throw new Error(`${name}: unreachable, computed fields are derived`)
    }
    if (field.default !== undefined) {
      return `${indent}w_.${typeToFn(field.type)}(d_.${name} ?? ${formatValue(field.default)})`
    }
    return `${indent}w_.${typeToFn(field.type)}(d_.${name})`
  })
  return mergeSkips(lines)
}

/** Reserves the offset, and queues its target to be written. */
function genOffsetWrite(field: OffsetDef, name: string, indent: string) {
  if (!field.nullable) {
    return `${indent}${genOffsetReserve(field, `d_.${name}`, indent)}`
  }
  // A local, since the null check doesn't narrow d_.${name} in the callback
  const inner = indent + '  '
  return `\
${indent}if (d_.${name} === null) {
${inner}w_.${field.type}(0)
${indent}} else {
${inner}const ${name} = d_.${name}
${inner}${genOffsetReserve(field, name, inner)}
${indent}}`
}

function genOffsetReserve(field: OffsetDef, ref: string, indent: string) {
  const { target } = field
  let write: string
  // Structs are keyed by the object, so one shared by several offsets is
  // written once, without comparing bytes
  let key = ''
  if (target.kind === 'struct' || target.kind === 'versioned') {
    write = `write${target.name}(w_, ${ref})`
    key = `, ${ref}`
  } else if (target.kind === 'bytes') {
    write = `w_.buffer(${ref})`
  } else {
    write = `{\n${genArrayWrite(target, ref, indent + '  ')}\n${indent}}`
  }
  return `w_.offset${field.type === 'u16' ? 16 : 32}(() => ${write}${key})`
}

/**
 * Writes every element of an array. Numeric elements use `Writer.array`;
 * others are written one at a time.
 */
function genArrayWrite(field: ArrayDef, ref: string, indent: string): string {
  const { count, element } = field
  if (typeof count !== 'string' && count.kind === 'leadingCount') {
    const write = genArrayWrite(
      { ...field, count: { kind: 'toEnd' } },
      ref,
      indent,
    )
    return `${indent}w_.${typeToFn(count.type)}(${ref}.length)\n${write}`
  }
  if (element.kind === 'primitive' && WRITER_ARRAY_TYPES.has(element.type)) {
    return `${indent}w_.array('${element.type}', ${ref})`
  }
  return `${indent}for (const item of ${ref}) {\n${indent}  ${genArrayElementWriter(field)}\n${indent}}`
}

/** The types `Writer.array` can write. */
const WRITER_ARRAY_TYPES = new Set<PrimitiveType>([
  'u8',
  'i8',
  'u16',
  'i16',
  'u24',
  'u32',
  'i32',
  'f2dot14',
])

function genArrayElementWriter(field: ArrayDef): string {
  const { element } = field
  if (element.kind === 'primitive') return `w_.${typeToFn(element.type)}(item)`
  if (element.kind === 'flags') {
    return `w_.${typeToFn(element.type)}(item.value)`
  }
  return `write${element.name}(w_, item)`
}

// ---- Versioned generation ---------------------------------------------------

function genVersionedCode(def: VersionedDef, isNested: boolean) {
  for (const v of def.variants) {
    assertNoDefaults(v.struct.name, v.struct.fields)
    validateCounts(v.struct.name, v.struct.fields)
  }
  const interfaces = def.variants.map((v) => genVariantInterface(def, v))
  const unionType = `export type ${def.name} = ${def.variants.map((v) => v.struct.name).join(' | ')}`
  const reader = genVersionedReader(def)
  const writer =
    isNested ? genNestedVersionedWriter(def) : genVersionedWriter(def)
  return [...interfaces, unionType, reader, writer].join('\n\n')
}

function genVariantInterface(def: VersionedDef, variant: VersionedVariant) {
  const fields = genInterfaceFields(variant.struct.fields)
  return `export interface ${variant.struct.name} {\n  ${def.field}: ${formatLead(def, variant.version)}\n${fields}\n}`
}

function genVersionedReader(def: VersionedDef) {
  const lead = def.field
  const cases = def.variants.map((v) => {
    const lines = genReadLines(v.struct.fields, '      ')
    const returnFields = genReturnFields(v.struct.fields, '        ')
    return `    case ${formatLead(def, v.version)}: {\n${lines.join('\n')}\n      return {\n        ${lead},\n${returnFields}\n      }\n    }`
  })

  return `\
export function read${def.name}(r_: Reader): ${def.name} {
  const ${lead} = r_.${typeToFn(def.versionType)}()
  switch (${lead}) {
${cases.join('\n')}
    default:
      throw new Error(\`Unknown ${def.name} ${lead}: ${lead === 'format' ? `\${${lead}}` : `0x\${${lead}.toString(16).toUpperCase()}`}\`)
  }
}`
}

function genVersionedWriter(def: VersionedDef) {
  assertLeadType(def)
  const cases = def.variants.map((v) => {
    const fields = v.struct.fields
    const writerInit = genWriterInit(fields, primitiveSize(def.versionType))
    const lines = [
      `      const w_ = ${writerInit}`,
      ...genStructWrite(fields, '      ', true, genLeadWrite(def)),
      `      return w_.toBuffer()`,
    ]
    return `    case ${formatLead(def, v.version)}: {\n${lines.join('\n')}\n    }`
  })

  return `\
export function write${def.name}(d_: ${def.name}): Uint8Array {
  switch (d_.${def.field}) {
${cases.join('\n')}
    default:
      throw new Error(\`Unknown ${def.name} ${def.field}\`)
  }
}`
}

/** Versioned structs inside other structs write into their parent's writer. */
function genNestedVersionedWriter(def: VersionedDef) {
  assertLeadType(def)
  const cases = def.variants.map((v) => {
    const lines = genStructWrite(
      v.struct.fields,
      '      ',
      false,
      genLeadWrite(def),
    )
    return `    case ${formatLead(def, v.version)}: {\n${lines.join('\n')}\n      return\n    }`
  })

  return `\
export function write${def.name}(w_: Writer, d_: ${def.name}): void {
  switch (d_.${def.field}) {
${cases.join('\n')}
    default:
      throw new Error(\`Unknown ${def.name} ${def.field}\`)
  }
}`
}

function genLeadWrite(def: VersionedDef) {
  return `w_.${typeToFn(def.versionType)}(d_.${def.field})`
}

function assertLeadType(def: VersionedDef) {
  if (def.variants.some((v) => hasLength(v.struct.fields))) {
    if (def.versionType !== LEAD_TYPE) {
      throw new Error(`${def.name}: lengths need a ${LEAD_TYPE} ${def.field}`)
    }
  }
}

/** A version as hex, like `0x00010000`, and a format as a plain number. */
function formatLead(def: VersionedDef, value: number) {
  if (def.field === 'format') return String(value)
  return formatVersionHex(value, def.versionType)
}

function formatVersionHex(value: number, type: PrimitiveType): string {
  const digits = primitiveSize(type) * 2
  return `0x${value.toString(16).toUpperCase().padStart(digits, '0')}`
}

// ---- Additive generation ----------------------------------------------------

function genAdditiveCode(def: AdditiveDef) {
  for (const tier of def.tiers) {
    assertNoDefaults(def.name, tier.fields)
    if (Object.values(tier.fields).some((f) => f.kind === 'offset')) {
      throw new Error(
        `${def.name}: offsets aren't supported in additive tables`,
      )
    }
  }
  validateCounts(
    def.name,
    Object.assign({}, ...def.tiers.map((t) => t.fields)) as Record<
      string,
      FieldDef
    >,
  )
  return [
    genAdditiveInterface(def),
    genAdditiveReader(def),
    genAdditiveWriter(def),
  ].join('\n\n')
}

function genAdditiveInterface(def: AdditiveDef) {
  const blocks: string[] = []

  // Unexported tier field interfaces
  for (const tier of def.tiers) {
    const fields = Object.entries(tier.fields)
      .filter(([, f]) => f.kind !== 'reserved' && f.kind !== 'fixed')
      .map(([name, field]) => {
        const doc = 'doc' in field && field.doc ? `  /** ${field.doc} */\n` : ''
        return `${doc}  ${name}: ${fieldToTs(field)}`
      })
      .join('\n')
    blocks.push(`interface ${def.name}Tier${tier.minVersion} {\n${fields}\n}`)
  }

  // Exported variant interfaces — each extends all tiers up to and including its own
  for (let i = 0; i < def.tiers.length; i++) {
    const tier = def.tiers[i]
    const nextTier = def.tiers[i + 1]
    const versionType = genVersionType(tier.minVersion, nextTier?.minVersion)
    const extendsClause = def.tiers
      .slice(0, i + 1)
      .map((t) => `${def.name}Tier${t.minVersion}`)
      .join(', ')
    blocks.push(
      `export interface ${def.name}V${tier.minVersion} extends ${extendsClause} {\n  version: ${versionType}\n}`,
    )
  }

  // Union type
  const union = def.tiers.map((t) => `${def.name}V${t.minVersion}`).join(' | ')
  blocks.push(`export type ${def.name} = ${union}`)

  return blocks.join('\n\n')
}

function genVersionType(minVersion: number, nextMinVersion?: number): string {
  if (nextMinVersion === undefined || nextMinVersion === minVersion + 1) {
    return String(minVersion)
  }
  const versions: number[] = []
  for (let v = minVersion; v < nextMinVersion; v++) versions.push(v)
  return versions.join(' | ')
}

function genAdditiveReader(def: AdditiveDef) {
  const baseTier = def.tiers[0]
  const laterTiers = def.tiers.slice(1)

  const baseLines = mapMergingSkips(baseTier.fields, (name, field) => {
    if (field.kind === 'reserved') return `  r_.skip(${field.bytes})`
    if (field.kind === 'fixed') {
      const val = formatValue(field.value)
      return `  if (r_.${typeToFn(field.type)}() !== ${val}) throw new Error('${name}: expected ${val}')`
    }
    return `  const ${name} = ${genFieldReadExpr(field)}`
  })

  const nullInits = laterTiers.flatMap((tier) =>
    Object.entries(tier.fields)
      .filter(([, f]) => f.kind !== 'reserved' && f.kind !== 'fixed')
      .map(([name, field]) => `  let ${name}: ${fieldToTs(field)} | undefined`),
  )

  const nestedIfs = genAdditiveReaderTiers(laterTiers, '  ')

  const allReturnFields = [
    'version',
    ...def.tiers.flatMap((tier) =>
      Object.entries(tier.fields)
        .filter(([, f]) => f.kind !== 'reserved' && f.kind !== 'fixed')
        .map(([name]) => name),
    ),
  ]
  const returnFields = allReturnFields.map((n) => `    ${n},`).join('\n')

  return `\
export function read${def.name}(r_: Reader): ${def.name} {
  const version = r_.${typeToFn(def.versionType)}()
${baseLines.join('\n')}
${nullInits.length ? nullInits.join('\n') + '\n' : ''}\
${nestedIfs}
  return {
${returnFields}
  } as ${def.name}
}`
}

function genAdditiveReaderTiers(tiers: AdditiveTier[], indent: string): string {
  if (tiers.length === 0) return ''
  const [tier, ...rest] = tiers
  const fieldLines = mapMergingSkips(tier.fields, (name, field) => {
    if (field.kind === 'reserved') return `${indent}  r_.skip(${field.bytes})`
    if (field.kind === 'fixed') {
      const val = formatValue(field.value)
      return `${indent}  if (r_.${typeToFn(field.type)}() !== ${val}) throw new Error('${name}: expected ${val}')`
    }
    return `${indent}  ${name} = ${genFieldReadExpr(field)}`
  })
  const inner = genAdditiveReaderTiers(rest, indent + '  ')
  const body = [...fieldLines, ...(inner ? [inner] : [])].join('\n')
  return `${indent}if (version >= ${tier.minVersion}) {\n${body}\n${indent}}`
}

function genAdditiveWriter(def: AdditiveDef) {
  const baseTier = def.tiers[0]
  const laterTiers = def.tiers.slice(1)

  const baseSize =
    primitiveSize(def.versionType) +
    Object.values(baseTier.fields).reduce((s, f) => s + fieldSize(f), 0)
  const sizeLines = [`  let size = ${baseSize}`]
  for (const tier of laterTiers) {
    const tierSize = Object.values(tier.fields).reduce(
      (s, f) => s + fieldSize(f),
      0,
    )
    sizeLines.push(
      `  if (d_.version >= ${tier.minVersion}) size += ${tierSize}`,
    )
  }

  const baseWrites = mapMergingSkips(
    baseTier.fields,
    (name, field) => `  ${genFieldWriteExpr(field, name)}`,
  )

  const nestedIfs = genAdditiveWriterTiers(laterTiers, '  ', def.name)

  return `\
export function write${def.name}(d_: ${def.name}): Uint8Array {
${sizeLines.join('\n')}
  const w_ = new Writer(size)
  w_.${typeToFn(def.versionType)}(d_.version)
${baseWrites.join('\n')}
${nestedIfs}
  return w_.toBuffer()
}`
}

function genAdditiveWriterTiers(
  tiers: AdditiveTier[],
  indent: string,
  defName: string,
): string {
  if (tiers.length === 0) return ''
  const [tier, ...rest] = tiers
  const varName = `d${tier.minVersion}_`
  const castLine = `${indent}  const ${varName} = d_ as ${defName}V${tier.minVersion}`
  const fieldLines = mapMergingSkips(
    tier.fields,
    (name, field) =>
      `${indent}  ${genFieldWriteExpr(field, name, false, varName)}`,
  )
  const inner = genAdditiveWriterTiers(rest, indent + '  ', defName)
  const body = [castLine, ...fieldLines, ...(inner ? [inner] : [])].join('\n')
  return `${indent}if (d_.version >= ${tier.minVersion}) {\n${body}\n${indent}}`
}

function genFieldWriteExpr(
  field: FieldDef,
  name: string,
  nonNull = false,
  varName = 'd_',
): string {
  const ref = nonNull ? `${varName}.${name}!` : `${varName}.${name}`
  if (field.kind === 'reserved') return `w_.skip(${field.bytes})`
  if (field.kind === 'bytes') return `w_.buffer(${ref})`
  if (field.kind === 'fixed') {
    return `w_.${typeToFn(field.type)}(${formatValue(field.value)})`
  }
  if (field.kind === 'flags') {
    return `w_.${typeToFn(field.type)}(write${field.name}(${ref}))`
  }
  if (field.kind === 'struct') return `write${field.name}(w_, ${ref})`
  if (field.kind === 'array') {
    return genArrayWrite(field, ref, '')
  }
  return `w_.${typeToFn(field.type)}(${ref})`
}

// ---- Whole generation -------------------------------------------------------

function genWholeCode(def: WholeDef) {
  const { field } = def
  if (field.kind === 'array' && typeof field.count === 'string') {
    throw new Error(`${def.name}: a whole table's array count must be s.toEnd`)
  }
  const doc = def.doc ? `/** ${def.doc} */\n` : ''
  // Bytes are already in their written form
  const write =
    field.kind === 'bytes' ?
      `  return d_`
    : `\
  const w_ = new Writer(${computeWriterSize({ d: field }, 0)!.replace('d_.d.', 'd_.')})
${genArrayWrite(field, 'd_', '  ')}
  return w_.toBuffer()`
  return `\
${doc}export type ${def.name} = ${fieldToTs(field)}

export function read${def.name}(r_: Reader): ${def.name} {
  return ${genFieldReadExpr(field)}
}

export function write${def.name}(d_: ${def.name}): Uint8Array {
${write}
}`
}

// ---- Helpers ----------------------------------------------------------------

/** A line that skips bytes: its indent, the reader or writer, and a count. */
const SKIP = /^(\s*)([rw]_)\.skip\((\d+)\)$/

/** Combines consecutive `skip` calls, like those for adjacent reserved fields. */
function mergeSkips(lines: string[]): string[] {
  const merged: string[] = []
  for (const line of lines) {
    const skip = SKIP.exec(line)
    const prev = skip && SKIP.exec(merged.at(-1) ?? '')
    if (skip && prev?.[1] === skip[1] && prev[2] === skip[2]) {
      merged[merged.length - 1] =
        `${skip[1]}${skip[2]}.skip(${Number(prev[3]) + Number(skip[3])})`
    } else {
      merged.push(line)
    }
  }
  return merged
}

/** Maps each field to a line, then merges consecutive skips. */
function mapMergingSkips(
  fields: Record<string, FieldDef>,
  fn: (name: string, field: FieldDef) => string,
): string[] {
  return mergeSkips(
    Object.entries(fields).map(([name, field]) => fn(name, field)),
  )
}

function fieldToTs(field: FieldDef | VersionedDef): string {
  if (field.kind === 'reserved') return 'never'
  if (field.kind === 'bytes') return 'Uint8Array'
  if (field.kind === 'flags') return field.name
  if (field.kind === 'struct') return field.name
  if (field.kind === 'versioned') return field.name
  if (field.kind === 'array') return `${fieldToTs(field.element)}[]`
  if (field.kind === 'offset') {
    return fieldToTs(field.target) + (field.nullable ? ' | null' : '')
  }
  if (field.kind === 'primitive' && field.tsType) return field.tsType.name
  return primitiveToTs(field.type)
}

/** The type a field holds, through arrays and offsets. */
function innerType(field: FieldDef | VersionedDef): FieldDef | VersionedDef {
  if (field.kind === 'offset') return innerType(field.target)
  if (field.kind === 'array') return field.element
  return field
}

function primitiveToTs(type: PrimitiveType): string {
  switch (type) {
    case 'i64':
      return 'bigint'
    case 'tag':
      return 'string'
    case 'Date':
      return 'Date'
    default:
      return 'number'
  }
}

function typeToFn(type: PrimitiveType): string {
  switch (type) {
    case 'Date':
      return 'date'
    default:
      return type
  }
}

/** The size of an array element, or null if it varies. */
function elementSize(el: PrimitiveDef | FlagsDef | StructDef): number | null {
  if (el.kind !== 'struct') return primitiveSize(el.type)
  let size = 0
  for (const field of Object.values(el.fields)) {
    if (field.kind === 'array') return null
    if (field.kind === 'bytes' && typeof field.count !== 'number') return null
    if (field.kind === 'struct') {
      const nested = elementSize(field)
      if (nested === null) return null
      size += nested
    } else {
      size += fieldSize(field)
    }
  }
  return size
}

/** Returns a writer size: a number string if fully static, an expression string if dynamic, or null if unknown. */
function computeWriterSize(
  fields: Record<string, FieldDef>,
  baseSize: number,
): string | null {
  const fixedSize =
    baseSize + Object.values(fields).reduce((sum, f) => sum + fieldSize(f), 0)
  const arrayTerms: string[] = []

  for (const [name, field] of Object.entries(fields)) {
    if (field.kind === 'bytes' && typeof field.count !== 'number') {
      arrayTerms.push(`d_.${name}.length`)
    }
    if (field.kind !== 'array') continue
    const es = elementSize(field.element)
    if (es === null) return null
    arrayTerms.push(
      es === 1 ? `d_.${name}.length` : `d_.${name}.length * ${es}`,
    )
  }

  if (arrayTerms.length === 0) return String(fixedSize)
  if (fixedSize === 0) return arrayTerms.join(' + ')
  return [fixedSize, ...arrayTerms].join(' + ')
}

function fieldSize(field: FieldDef): number {
  if (field.kind === 'reserved') return field.bytes
  if (field.kind === 'bytes') {
    return typeof field.count === 'number' ? field.count : 0
  }
  if (field.kind === 'fixed') return primitiveSize(field.type)
  if (field.kind === 'flags') return primitiveSize(field.type)
  if (field.kind === 'struct') return 0
  if (field.kind === 'array') return 0
  return primitiveSize(field.type)
}

function formatValue(value: number | bigint | string): string {
  if (typeof value === 'bigint') return `${value}n`
  if (typeof value === 'string') return JSON.stringify(value)
  if (value > 0xff) return `0x${value.toString(16).toUpperCase()}`
  return String(value)
}

function primitiveSize(type: PrimitiveType): number {
  switch (type) {
    case 'u8':
    case 'i8':
      return 1
    case 'u16':
    case 'i16':
    case 'f2dot14':
      return 2
    case 'u24':
      return 3
    case 'u32':
    case 'i32':
    case 'f16dot16':
    case 'tag':
      return 4
    case 'i64':
    case 'Date':
      return 8
    default:
      return 0
  }
}
