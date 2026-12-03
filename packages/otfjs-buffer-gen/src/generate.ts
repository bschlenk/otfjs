import type {
  AdditiveDef,
  AdditiveTier,
  ArrayDef,
  BytesDef,
  FieldDef,
  FlagsDef,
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

  // Also collect the flags and structs that fields use, whether or not the
  // module exports them. Structs used by other structs are written into
  // their parent's writer, so they're generated differently, and after the
  // structs that use them.
  const nestedStructs: StructDef[] = []
  const nestedNames = new Set<string>()
  const visit = (fields: Record<string, FieldDef>) => {
    for (const field of Object.values(fields)) {
      const type = field.kind === 'array' ? field.element : field
      if (type.kind === 'flags' && !seen.has(type.name)) {
        seen.add(type.name)
        flagsDefs.push(type)
      } else if (type.kind === 'struct' && !nestedNames.has(type.name)) {
        nestedNames.add(type.name)
        nestedStructs.push(type)
        visit(type.fields)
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

  for (const def of versionedDefs) {
    blocks.push(genVersionedCode(def))
  }

  for (const def of additiveDefs) {
    blocks.push(genAdditiveCode(def))
  }

  for (const def of nestedStructs) {
    blocks.push(
      genStructInterface(def),
      genStructReader(def),
      genNestedStructWriter(def),
    )
  }

  const body = blocks.join('\n\n')
  // flags-only schemas don't construct a Writer
  const imports =
    body.includes('new Writer(') ? 'type Reader, Writer' : 'type Reader'

  return (
    generatedHeader(sourceFile) +
    `import { ${imports} } from '@otfjs/buffer'\n` +
    `\n` +
    body +
    `\n`
  )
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
export function read${def.name}(r: Reader): ${def.name} {
  return new ${def.name}(r.${typeToFn(def.type)}())
}`
}

function mask(width: number) {
  return `0x${((1 << width) - 1).toString(16)}`
}

// ---- Struct generation ------------------------------------------------------

/**
 * Fields that hold an array's count and nothing else. They're left out of
 * the interface, and writers derive them from the array's length.
 */
function getCountFields(fields: Record<string, FieldDef>): Set<string> {
  const countFields = new Set<string>()
  for (const field of Object.values(fields)) {
    if (
      field.kind === 'array' &&
      typeof field.count === 'string' &&
      Object.hasOwn(fields, field.count)
    ) {
      countFields.add(field.count)
    }
  }
  return countFields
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
  for (const [arrayName, field] of Object.entries(fields)) {
    if (field.kind !== 'array' || typeof field.count !== 'string') continue
    const where = `${name}.${arrayName}`
    if (!/^[\w\s+\-*/()]+$/.test(field.count)) {
      throw new Error(`${where}: invalid count '${field.count}'`)
    }
    for (const [id] of field.count.matchAll(/[A-Za-z_]\w*/g)) {
      if (Object.hasOwn(args, id)) continue
      const countIdx = fieldNames.indexOf(id)
      if (countIdx === -1) {
        throw new Error(`${where}: count field '${id}' not found`)
      }
      if (countIdx >= fieldNames.indexOf(arrayName)) {
        throw new Error(
          `${where}: count field '${id}' must come before the array`,
        )
      }
      if (fields[id].kind !== 'primitive') {
        throw new Error(`${where}: count field '${id}' must be a primitive`)
      }
    }
  }
}

function genStructInterface(def: StructDef) {
  validateCounts(def.name, def.fields, def.args)
  const countFields = getCountFields(def.fields)
  const fields = Object.entries(def.fields)
    .filter(
      ([name, field]) =>
        field.kind !== 'reserved' &&
        field.kind !== 'fixed' &&
        !countFields.has(name),
    )
    .map(([name, field]) => {
      const doc = 'doc' in field && field.doc ? `  /** ${field.doc} */\n` : ''
      return `${doc}  ${name}: ${fieldToTs(field)}`
    })
    .join('\n')
  const iface = `export interface ${def.name} {\n${fields}\n}`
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
  const countFields = getCountFields(def.fields)
  const lines = Object.entries(def.fields).map(([name, field]) => {
    if (field.kind === 'reserved') return `  r.skip(${field.bytes})`
    if (field.kind === 'fixed') {
      const val = formatValue(field.value)
      return `  if (r.${typeToFn(field.type)}() !== ${val}) throw new Error('${name}: expected ${val}')`
    }
    return `  const ${name} = ${genFieldReadExpr(field)}`
  })

  const returnFields = Object.entries(def.fields)
    .filter(
      ([name, field]) =>
        field.kind !== 'reserved' &&
        field.kind !== 'fixed' &&
        !countFields.has(name),
    )
    .map(([name]) => `    ${name},`)
    .join('\n')

  const params = Object.entries(def.args ?? {})
    .map(([name, arg]) => `, ${name}: ${primitiveToTs(arg.type)}`)
    .join('')

  return `\
export function read${def.name}(r: Reader${params}): ${def.name} {
${lines.join('\n')}

  return {
${returnFields}
  }
}`
}

/** Reads any field but reserved and fixed ones, which aren't kept. */
function genFieldReadExpr(field: FieldDef): string {
  if (field.kind === 'bytes') return genBytesReadExpr(field)
  if (field.kind === 'array') return genArrayReadExpr(field)
  if (field.kind === 'flags') return `read${field.name}(r)`
  if (field.kind === 'struct') return `read${field.name}(r)`
  return `r.${typeToFn((field as { type: PrimitiveType }).type)}()`
}

function genArrayReadExpr(field: ArrayDef): string {
  const { count, element } = field
  let n: string
  if (typeof count === 'string') {
    n = count
  } else {
    const size = elementSize(element)
    if (size === null) {
      throw new Error(
        `s.toEnd needs elements of a fixed size, but ${element.kind === 'struct' ? element.name : 'the element'} varies`,
      )
    }
    n = countToEnd(size)
  }
  return `r.array(${n}, ${genArrayElementReader(field)})`
}

function genBytesReadExpr(field: BytesDef): string {
  const { count } = field
  return typeof count === 'number' ? `r.u8Array(${count})` : `r.u8Array()`
}

/** The number of elements of `size` bytes left in the reader. */
function countToEnd(size: number): string {
  if (size === 1) return 'r.remaining'
  return `Math.floor(r.remaining / ${size})`
}

function genArrayElementReader(field: ArrayDef): string {
  const { element } = field
  if (element.kind === 'primitive') {
    return `(r) => r.${typeToFn(element.type)}()`
  }
  if (element.kind === 'flags') return `read${element.name}`
  return `read${element.name}`
}

function genStructWriter(def: StructDef) {
  const size = computeWriterSize(def.fields, 0)
  const writerInit = size === null ? `new Writer()` : `new Writer(${size})`
  const input = hasDefaults(def.fields) ? `${def.name}Init` : def.name
  return `\
export function write${def.name}(d: ${input}): Uint8Array {
  const w = ${writerInit}

${genStructWriterLines(def).join('\n')}

  return w.toBuffer()
}`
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
export function write${def.name}(w: Writer, d: ${def.name}): void {
${genStructWriterLines(def).join('\n')}
}`
}

function genStructWriterLines(def: StructDef) {
  const countFields = getCountFields(def.fields)
  return Object.entries(def.fields).map(([name, field]) => {
    if (field.kind === 'reserved') return `  w.skip(${field.bytes})`
    if (field.kind === 'bytes') return `  w.buffer(d.${name})`
    if (field.kind === 'fixed') {
      return `  w.${typeToFn(field.type)}(${formatValue(field.value)})`
    }
    if (field.kind === 'array') {
      return genArrayWrite(field, `d.${name}`, '  ')
    }
    if (field.kind === 'flags') {
      return `  w.${typeToFn(field.type)}(d.${name}.value)`
    }
    if (field.kind === 'struct') return `  write${field.name}(w, d.${name})`
    if (countFields.has(name)) {
      return `  w.${typeToFn((field as { type: PrimitiveType }).type)}(d.${getArrayForCountField(name, def.fields)}.length)`
    }
    if (field.default !== undefined) {
      return `  w.${typeToFn(field.type)}(d.${name} ?? ${formatValue(field.default)})`
    }
    return `  w.${typeToFn(field.type)}(d.${name})`
  })
}

function getArrayForCountField(
  countFieldName: string,
  fields: Record<string, FieldDef>,
): string {
  for (const [name, field] of Object.entries(fields)) {
    if (field.kind === 'array' && field.count === countFieldName) {
      return name
    }
  }
  throw new Error(`No array field found for count field '${countFieldName}'`)
}

/**
 * Writes every element of an array. Numeric elements use `Writer.array`;
 * others are written one at a time.
 */
function genArrayWrite(field: ArrayDef, ref: string, indent: string): string {
  const { element } = field
  if (element.kind === 'primitive' && WRITER_ARRAY_TYPES.has(element.type)) {
    return `${indent}w.array('${element.type}', ${ref})`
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
  if (element.kind === 'primitive') return `w.${typeToFn(element.type)}(item)`
  if (element.kind === 'flags') {
    return `w.${typeToFn(element.type)}(item.value)`
  }
  return `write${element.name}(w, item)`
}

// ---- Versioned generation ---------------------------------------------------

function genVersionedCode(def: VersionedDef) {
  for (const v of def.variants) {
    assertNoDefaults(v.struct.name, v.struct.fields)
    validateCounts(v.struct.name, v.struct.fields)
  }
  const interfaces = def.variants.map((v) =>
    genVariantInterface(v, def.versionType),
  )
  const unionType = `export type ${def.name} = ${def.variants.map((v) => v.struct.name).join(' | ')}`
  const reader = genVersionedReader(def)
  const writer = genVersionedWriter(def)
  return [...interfaces, unionType, reader, writer].join('\n\n')
}

function genVariantInterface(
  variant: VersionedVariant,
  versionType: PrimitiveType,
) {
  const versionHex = formatVersionHex(variant.version, versionType)
  const countFields = getCountFields(variant.struct.fields)
  const fields = Object.entries(variant.struct.fields)
    .filter(
      ([name, field]) =>
        field.kind !== 'reserved' &&
        field.kind !== 'fixed' &&
        !countFields.has(name),
    )
    .map(([name, field]) => {
      const doc = 'doc' in field && field.doc ? `  /** ${field.doc} */\n` : ''
      return `${doc}  ${name}: ${fieldToTs(field)}`
    })
    .join('\n')
  return `export interface ${variant.struct.name} {\n  version: ${versionHex}\n${fields}\n}`
}

function genVersionedReader(def: VersionedDef) {
  const cases = def.variants.map((v) => {
    const versionHex = formatVersionHex(v.version, def.versionType)
    const lines = Object.entries(v.struct.fields).map(([name, field]) => {
      if (field.kind === 'reserved') return `      r.skip(${field.bytes})`
      if (field.kind === 'fixed') {
        const val = formatValue(field.value)
        return `      if (r.${typeToFn(field.type)}() !== ${val}) throw new Error('${name}: expected ${val}')`
      }
      return `      const ${name} = ${genFieldReadExpr(field)}`
    })
    const countFields = getCountFields(v.struct.fields)
    const returnFields = Object.entries(v.struct.fields)
      .filter(
        ([name, field]) =>
          field.kind !== 'reserved' &&
          field.kind !== 'fixed' &&
          !countFields.has(name),
      )
      .map(([name]) => `        ${name},`)
      .join('\n')
    return `    case ${versionHex}: {\n${lines.join('\n')}\n      return {\n        version,\n${returnFields}\n      }\n    }`
  })

  return `\
export function read${def.name}(r: Reader): ${def.name} {
  const version = r.${typeToFn(def.versionType)}()
  switch (version) {
${cases.join('\n')}
    default:
      throw new Error(\`Unknown ${def.name} version: 0x\${version.toString(16).toUpperCase()}\`)
  }
}`
}

function genVersionedWriter(def: VersionedDef) {
  const cases = def.variants.map((v) => {
    const versionHex = formatVersionHex(v.version, def.versionType)
    const countFields = getCountFields(v.struct.fields)
    const size = computeWriterSize(
      v.struct.fields,
      primitiveSize(def.versionType),
    )
    const lines = Object.entries(v.struct.fields).map(([name, field]) => {
      if (field.kind === 'reserved') return `      w.skip(${field.bytes})`
      if (field.kind === 'bytes') return `      w.buffer(d.${name})`
      if (field.kind === 'fixed') {
        return `      w.${typeToFn(field.type)}(${formatValue(field.value)})`
      }
      if (field.kind === 'flags') {
        return `      w.${typeToFn(field.type)}(d.${name}.value)`
      }
      if (field.kind === 'struct') {
        return `      write${field.name}(w, d.${name})`
      }
      if (field.kind === 'array') {
        return genArrayWrite(field, `d.${name}`, '      ')
      }
      if (countFields.has(name)) {
        return `      w.${typeToFn((field as { type: PrimitiveType }).type)}(d.${getArrayForCountField(name, v.struct.fields)}.length)`
      }
      return `      w.${typeToFn(field.type)}(d.${name})`
    })
    const writerInit = size === null ? `new Writer()` : `new Writer(${size})`
    return `    case ${versionHex}: {\n      const w = ${writerInit}\n      w.${typeToFn(def.versionType)}(d.version)\n${lines.join('\n')}\n      return w.toBuffer()\n    }`
  })

  return `\
export function write${def.name}(d: ${def.name}): Uint8Array {
  switch (d.version) {
${cases.join('\n')}
    default:
      throw new Error(\`Unknown ${def.name} version\`)
  }
}`
}

function formatVersionHex(value: number, type: PrimitiveType): string {
  const digits = primitiveSize(type) * 2
  return `0x${value.toString(16).toUpperCase().padStart(digits, '0')}`
}

// ---- Additive generation ----------------------------------------------------

function genAdditiveCode(def: AdditiveDef) {
  for (const tier of def.tiers) assertNoDefaults(def.name, tier.fields)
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

  const baseLines = Object.entries(baseTier.fields).map(([name, field]) => {
    if (field.kind === 'reserved') return `  r.skip(${field.bytes})`
    if (field.kind === 'fixed') {
      const val = formatValue(field.value)
      return `  if (r.${typeToFn(field.type)}() !== ${val}) throw new Error('${name}: expected ${val}')`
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
export function read${def.name}(r: Reader): ${def.name} {
  const version = r.${typeToFn(def.versionType)}()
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
  const fieldLines = Object.entries(tier.fields).map(([name, field]) => {
    if (field.kind === 'reserved') return `${indent}  r.skip(${field.bytes})`
    if (field.kind === 'fixed') {
      const val = formatValue(field.value)
      return `${indent}  if (r.${typeToFn(field.type)}() !== ${val}) throw new Error('${name}: expected ${val}')`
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
    sizeLines.push(`  if (d.version >= ${tier.minVersion}) size += ${tierSize}`)
  }

  const baseWrites = Object.entries(baseTier.fields).map(
    ([name, field]) => `  ${genFieldWriteExpr(field, name)}`,
  )

  const nestedIfs = genAdditiveWriterTiers(laterTiers, '  ', def.name)

  return `\
export function write${def.name}(d: ${def.name}): Uint8Array {
${sizeLines.join('\n')}
  const w = new Writer(size)
  w.${typeToFn(def.versionType)}(d.version)
${baseWrites.join('\n')}
${nestedIfs}
  return w.toBuffer()
}`
}

function genAdditiveWriterTiers(
  tiers: AdditiveTier[],
  indent: string,
  defName: string,
): string {
  if (tiers.length === 0) return ''
  const [tier, ...rest] = tiers
  const varName = `d${tier.minVersion}`
  const castLine = `${indent}  const ${varName} = d as ${defName}V${tier.minVersion}`
  const fieldLines = Object.entries(tier.fields).map(
    ([name, field]) =>
      `${indent}  ${genFieldWriteExpr(field, name, false, varName)}`,
  )
  const inner = genAdditiveWriterTiers(rest, indent + '  ', defName)
  const body = [castLine, ...fieldLines, ...(inner ? [inner] : [])].join('\n')
  return `${indent}if (d.version >= ${tier.minVersion}) {\n${body}\n${indent}}`
}

function genFieldWriteExpr(
  field: FieldDef,
  name: string,
  nonNull = false,
  varName = 'd',
): string {
  const ref = nonNull ? `${varName}.${name}!` : `${varName}.${name}`
  if (field.kind === 'reserved') return `w.skip(${field.bytes})`
  if (field.kind === 'bytes') return `w.buffer(${ref})`
  if (field.kind === 'fixed') {
    return `w.${typeToFn(field.type)}(${formatValue(field.value)})`
  }
  if (field.kind === 'flags') {
    return `w.${typeToFn(field.type)}(write${field.name}(${ref}))`
  }
  if (field.kind === 'struct') return `write${field.name}(w, ${ref})`
  if (field.kind === 'array') {
    return genArrayWrite(field, ref, '')
  }
  return `w.${typeToFn(field.type)}(${ref})`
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
      `  return d`
    : `\
  const w = new Writer(${computeWriterSize({ d: field }, 0)!.replace('d.d.', 'd.')})
${genArrayWrite(field, 'd', '  ')}
  return w.toBuffer()`
  return `\
${doc}export type ${def.name} = ${fieldToTs(field)}

export function read${def.name}(r: Reader): ${def.name} {
  return ${genFieldReadExpr(field)}
}

export function write${def.name}(d: ${def.name}): Uint8Array {
${write}
}`
}

// ---- Helpers ----------------------------------------------------------------

function fieldToTs(field: FieldDef): string {
  if (field.kind === 'reserved') return 'never'
  if (field.kind === 'bytes') return 'Uint8Array'
  if (field.kind === 'flags') return field.name
  if (field.kind === 'struct') return field.name
  if (field.kind === 'array') return `${fieldToTs(field.element)}[]`
  return primitiveToTs(field.type)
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
      arrayTerms.push(`d.${name}.length`)
    }
    if (field.kind !== 'array') continue
    const es = elementSize(field.element)
    if (es === null) return null
    arrayTerms.push(es === 1 ? `d.${name}.length` : `d.${name}.length * ${es}`)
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
