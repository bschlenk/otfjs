import type {
  AdditiveDef,
  AdditiveTier,
  ArrayDef,
  ArrayElement,
  BytesDef,
  CustomDef,
  FieldDef,
  FlagsDef,
  MatchDef,
  OffsetDef,
  PrimitiveDef,
  PrimitiveType,
  SelectDef,
  StructDef,
  VersionedDef,
  VersionedVariant,
  WhenDef,
  WhileFlag,
  WholeDef,
} from './schema.js'

/**
 * For a struct read with `s.whileFlag`: its writer takes a `more_`
 * argument, and sets or clears `bit` of its flags field `field` from it.
 */
interface MoreFlag {
  field: string
  bit: number
}

/** Names the generated code can use from `@otfjs/buffer`. */
type BufferImport = 'Writer' | 'type Writer' | 'toHex'

/** What the module being generated uses, collected by `useImport`. */
let bufferImports = new Set<BufferImport>()

/**
 * The args of the nested struct whose writer is being generated, which its
 * conditions refer to directly rather than through `d_`.
 */
let writerArgs: ReadonlySet<string> = new Set()

/**
 * Generates the TypeScript for one schema module: interfaces, readers and
 * writers for every schema value it exports. Returns null if the module
 * exports none.
 */
export function generate(
  module: Record<string, unknown>,
  sourceFile: string,
): string | null {
  bufferImports = new Set()
  const flagsDefs: FlagsDef[] = []
  const structDefs: StructDef[] = []
  const versionedDefs: VersionedDef[] = []
  const additiveDefs: AdditiveDef[] = []
  const wholeDefs: WholeDef[] = []
  const matchDefs: MatchDef[] = []
  const seen = new Set<string>()

  for (const value of Object.values(module)) {
    if (!isSchemaValue(value) || seen.has(value.name)) continue
    seen.add(value.name)
    switch (value.kind) {
      case 'flags':
        flagsDefs.push(value)
        break
      case 'struct':
        structDefs.push(value)
        break
      case 'versioned':
        versionedDefs.push(value)
        break
      case 'additive':
        additiveDefs.push(value)
        break
      case 'match':
        matchDefs.push(value)
        break
      case 'whole':
        wholeDefs.push(value)
        break
      default:
        unhandled(value)
    }
  }

  // Also collect the flags, structs and versioned structs that fields use,
  // whether or not the module exports them. Those used by other structs are
  // written into their parent's writer, so they're generated differently,
  // and after the structs that use them.
  const nested: (StructDef | VersionedDef)[] = []
  const nestedNames = new Set<string>()
  // Structs read with s.whileFlag, whose writers derive the flag
  const moreFlags = new Map<string, MoreFlag>()
  const visit = (fields: Record<string, FieldDef>) => {
    for (const field of Object.values(fields)) {
      const array = field.kind === 'when' ? field.field : field
      if (array.kind === 'array' && isWhileFlag(array.count)) {
        moreFlags.set(
          (array.element as StructDef).name,
          getMoreFlag(array.element, array.count),
        )
      }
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
  for (const def of matchDefs) {
    for (const variant of def.variants) visit(variant.struct.fields)
  }

  const topLevelStructs = structDefs.filter((d) => !nestedNames.has(d.name))
  const topLevelVersioned = versionedDefs.filter(
    (d) => !nestedNames.has(d.name),
  )

  if (
    flagsDefs.length === 0 &&
    structDefs.length === 0 &&
    versionedDefs.length === 0 &&
    additiveDefs.length === 0 &&
    wholeDefs.length === 0 &&
    matchDefs.length === 0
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

  for (const def of matchDefs) {
    blocks.push(genMatchCode(def))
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
        genNestedStructWriter(def, moreFlags.get(def.name)),
      )
    }
  }

  const body = blocks.join('\n\n')

  return (
    generatedHeader(sourceFile) +
    `import { ${genBufferImports()} } from '@otfjs/buffer'\n` +
    genTypeImports([
      ...structDefs.map((d) => d.fields),
      ...versionedDefs.flatMap((d) => d.variants.map((v) => v.struct.fields)),
      ...additiveDefs.flatMap((d) => d.tiers.map((t) => t.fields)),
      ...wholeDefs.map((d) => ({ [d.name]: d.field })),
      ...matchDefs.flatMap((d) => d.variants.map((v) => v.struct.fields)),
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

/**
 * Imports for the types `s.typed` fields use, and for the types and
 * functions of `s.custom` fields.
 */
function genTypeImports(fieldSets: Record<string, FieldDef>[]) {
  const byModule = new Map<
    string,
    { types: Set<string>; values: Set<string> }
  >()
  const get = (from: string) => {
    if (!byModule.has(from)) {
      byModule.set(from, { types: new Set(), values: new Set() })
    }
    return byModule.get(from)!
  }
  for (const fields of fieldSets) {
    for (const field of Object.values(fields)) {
      const type = innerType(field)
      if (type.kind === 'custom') {
        const { types, values } = get(type.from)
        types.add(type.name)
        values.add(`read${type.name}`).add(`write${type.name}`)
      }
      const primitives =
        type.kind === 'select' ?
          [...type.cases.map(([, t]) => t), type.otherwise]
        : type.kind === 'primitive' ? [type]
        : []
      for (const { tsType } of primitives) {
        if (tsType) get(tsType.from).types.add(tsType.name)
      }
    }
  }
  return [...byModule]
    .map(([from, { types, values }]) => {
      if (values.size === 0) {
        return `import type { ${[...types].join(', ')} } from '${from}'\n`
      }
      const names = [...[...types].map((n) => `type ${n}`), ...values]
      return `import { ${names.join(', ')} } from '${from}'\n`
    })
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
): v is
  StructDef | FlagsDef | VersionedDef | AdditiveDef | WholeDef | MatchDef {
  return (
    typeof v === 'object' &&
    v !== null &&
    'kind' in v &&
    'name' in v &&
    ((v as { kind: unknown }).kind === 'struct' ||
      (v as { kind: unknown }).kind === 'flags' ||
      (v as { kind: unknown }).kind === 'versioned' ||
      (v as { kind: unknown }).kind === 'additive' ||
      (v as { kind: unknown }).kind === 'whole' ||
      (v as { kind: unknown }).kind === 'match')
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
 * first array it counts that can't be null. A count of only arrays that can
 * be null is kept: it may mean more, like CPAL's colors per palette.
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
 * come before the array, and that conditions only use fields before them.
 * `fields` must be in the order they're read.
 */
function validateCounts(
  name: string,
  fields: Record<string, FieldDef>,
  args: Record<string, PrimitiveDef | FlagsDef> = {},
) {
  const fieldNames = Object.keys(fields)
  // Counts and lengths can only use primitives; conditions and custom
  // fields' args (`asCount` false) can use most fields
  const checkField = (
    where: string,
    id: string,
    before?: string,
    asCount = true,
  ) => {
    const label = asCount ? 'count field' : 'field'
    const idx = fieldNames.indexOf(id)
    if (idx === -1) throw new Error(`${where}: ${label} '${id}' not found`)
    if (before !== undefined && idx >= fieldNames.indexOf(before)) {
      const place = asCount ? 'the array' : 'it'
      throw new Error(`${where}: ${label} '${id}' must come before ${place}`)
    }
    const kinds = asCount ? COUNT_KINDS : CONDITION_KINDS
    if (!kinds.has(fields[id].kind)) {
      const problem =
        asCount ? 'must be a primitive' : `can't be a ${fields[id].kind}`
      throw new Error(`${where}: ${label} '${id}' ${problem}`)
    }
  }
  const checkCount = (where: string, count: string, before?: string) => {
    if (!/^[\w\s+\-*/()?:<>=!&|.]+$/.test(count)) {
      throw new Error(`${where}: invalid count '${count}'`)
    }
    for (const id of identifiers(count)) {
      if (!Object.hasOwn(args, id)) checkField(where, id, before)
    }
  }
  const checkCond = (where: string, cond: string, before?: string) => {
    const derived = getDerivedFields(fields)
    for (const [, id] of cond.matchAll(/\$(\w+)/g)) {
      if (Object.hasOwn(args, id)) continue
      checkField(where, id, before, false)
      // Writers evaluate conditions too, and don't have derived fields
      if (derived.has(id)) {
        throw new Error(`${where}: '${id}' is derived, so can't be used here`)
      }
    }
  }

  for (const [fieldName, field] of Object.entries(fields)) {
    const where = `${name}.${fieldName}`
    const inner = field.kind === 'when' ? field.field : field
    if (inner.kind === 'array' && typeof inner.count === 'string') {
      checkCount(where, inner.count, fieldName)
    }
    if (inner.kind === 'array' && isWhileFlag(inner.count)) {
      getMoreFlag(inner.element, inner.count)
    }
    if (inner.kind === 'bytes' && typeof inner.count === 'string') {
      checkCount(where, inner.count, fieldName)
    }
    if (field.kind === 'when') checkCond(where, field.cond, fieldName)
    // Offsets are followed after the whole struct is read, so the args of
    // their targets can come from anywhere in it
    for (const { struct, inline } of structUses(field)) {
      const expected = Object.keys(struct.args ?? {})
      const given = Object.keys(struct.passed ?? {})
      if (expected.join() !== given.join()) {
        throw new Error(
          `${where}: ${struct.name} needs args ${expected.join(', ') || 'none'}, but is given ${given.join(', ') || 'none'}; pass them with s.with, in that order`,
        )
      }
      for (const expr of given.map((arg) => struct.passed![arg])) {
        checkCond(where, expr, inline ? fieldName : undefined)
      }
    }
    if (field.kind === 'select') {
      for (const [cond] of field.cases) checkCond(where, cond, fieldName)
    }
    if (field.kind === 'custom') {
      for (const arg of field.args) {
        for (const id of identifiers(arg)) {
          if (!Object.hasOwn(args, id)) {
            checkField(where, id, fieldName, false)
          }
        }
      }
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
  'flags',
])

/** Field kinds that conditions and custom fields' args can refer to. */
const CONDITION_KINDS = new Set<FieldDef['kind']>([
  ...COUNT_KINDS,
  'array',
  'bytes',
  'struct',
  'select',
  'custom',
])

/** The names in an expression, leaving out properties, like `b` in `a.b`. */
function identifiers(expr: string): string[] {
  return [...expr.matchAll(/(?<![.\w$])[A-Za-z_]\w*/g)].map(([id]) => id)
}

function isToEnd(count: ArrayDef['count'] | BytesDef['count']) {
  return typeof count === 'object' && count.kind === 'toEnd'
}

function isWhileFlag(count: ArrayDef['count']): count is WhileFlag {
  return typeof count === 'object' && count.kind === 'whileFlag'
}

/** Checks an s.whileFlag array's elements have the flag it names. */
function getMoreFlag(element: ArrayDef['element'], count: WhileFlag): MoreFlag {
  const flags = element.kind === 'struct' ? element.fields[count.field] : null
  const bit = flags?.kind === 'flags' ? flags.bits[count.flag] : undefined
  if (typeof bit !== 'number') {
    throw new Error(
      `s.whileFlag needs struct elements with a flags field '${count.field}' with a one-bit flag '${count.flag}'`,
    )
  }
  return { field: count.field, bit }
}

/**
 * The nested structs a field uses, and whether each is read inline, rather
 * than through an offset.
 */
function structUses(
  field: FieldDef | VersionedDef,
  inline = true,
): { struct: StructDef; inline: boolean }[] {
  switch (field.kind) {
    case 'struct':
      return [{ struct: field, inline }]
    case 'when':
      return structUses(field.field, inline)
    case 'array':
      return structUses(field.element, inline)
    case 'offset':
      return structUses(field.target, false)
    default:
      return []
  }
}

/** Fields that counts, lengths and conditions use, which readers must keep. */
function getReferencedFields(fields: Record<string, FieldDef>) {
  const exprs: string[] = []
  const ids: string[] = []
  for (const field of Object.values(fields)) {
    const target =
      field.kind === 'offset' ? field.target
      : field.kind === 'when' ? field.field
      : field
    if (
      (target.kind === 'array' || target.kind === 'bytes') &&
      typeof target.count === 'string'
    ) {
      exprs.push(target.count)
    }
    if (field.kind === 'offset' && field.length) exprs.push(field.length)
    if (field.kind === 'custom') exprs.push(...field.args)
    const conds = [
      ...(field.kind === 'when' ? [field.cond]
      : field.kind === 'select' ? field.cases.map(([cond]) => cond)
      : []),
      ...structUses(field).flatMap(({ struct }) =>
        Object.values(struct.passed ?? {}),
      ),
    ]
    for (const cond of conds) {
      ids.push(...[...cond.matchAll(/\$(\w+)/g)].map(([, id]) => id))
    }
  }
  return new Set([...exprs.flatMap(identifiers), ...ids])
}

function genStructInterface(def: StructDef) {
  validateCounts(def.name, def.fields, def.args)
  const iface = `export interface ${def.name}${genExtends(def.fields)} {\n${genInterfaceFields(def.fields)}\n}`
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
    .map(([name, arg]) => `, ${name}: ${fieldToTs(arg)}`)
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
    .filter(([, field]) => !isSpread(field))
    .map(([name, field]) => {
      const doc = 'doc' in field && field.doc ? `  /** ${field.doc} */\n` : ''
      const optional = isOptional(field) ? '?' : ''
      return `${doc}  ${name}${optional}: ${fieldToTs(field)}`
    })
    .join('\n')
}

/**
 * Whether a field is conditional and left out when its condition is false.
 * Conditional arrays and bytes are empty instead.
 */
function isOptional(field: FieldDef): field is WhenDef {
  return (
    field.kind === 'when' &&
    field.field.kind !== 'array' &&
    field.field.kind !== 'bytes'
  )
}

/** Whether a field is a custom one whose type's fields are the struct's. */
function isSpread(field: FieldDef): field is CustomDef {
  return field.kind === 'custom' && field.spread
}

/** The `extends` clause for the types of spread custom fields. */
function genExtends(fields: Record<string, FieldDef>) {
  const names = Object.values(fields)
    .filter(isSpread)
    .map((f) => f.name)
  return names.length ? ` extends ${names.join(', ')}` : ''
}

/** Reads each field into a local named after it. */
function genReadLines(fields: Record<string, FieldDef>, indent: string) {
  const referenced = getReferencedFields(fields)
  const lines = Object.entries(fields).map(([name, field]) => {
    switch (field.kind) {
      case 'reserved':
        return `${indent}r_.skip(${field.bytes})`
      case 'fixed': {
        const val = formatValue(field.value)
        return `${indent}if (r_.${typeToFn(field.type)}() !== ${val}) throw new Error('${name}: expected ${val}')`
      }
      case 'offset':
        return `${indent}const ${name}Offset = r_.${field.type}()`
      case 'when':
        if (field.field.kind === 'offset') {
          return `${indent}const ${name}Offset = ${readCond(field.cond)} ? r_.${field.field.type}() : undefined`
        }
        break
      case 'length':
      case 'computed':
        // Only kept to read counts with
        if (!referenced.has(name)) {
          return `${indent}r_.skip(${primitiveSize(field.type)})`
        }
        break
    }
    return `${indent}const ${name} = ${genFieldReadExpr(field)}`
  })
  // Follow offsets once the struct is read, so counts and lengths can come
  // after them
  for (const [name, field] of Object.entries(fields)) {
    const offset =
      field.kind === 'offset' ? field
      : field.kind === 'when' && field.field.kind === 'offset' ? field.field
      : null
    if (!offset) continue
    const ref = `${name}Offset`
    const target = genOffsetTargetRead(offset, ref)
    const value = offset.nullable ? `${ref} ? ${target} : null` : target
    lines.push(
      field.kind === 'when' ?
        `${indent}const ${name} = ${ref} === undefined ? undefined : ${value}`
      : `${indent}const ${name} = ${value}`,
    )
  }
  return mergeSkips(lines)
}

function genOffsetTargetRead(field: OffsetDef, offset: string) {
  const { target } = field
  switch (target.kind) {
    case 'custom':
      return `read${target.name}(r_.subtable(${offset})${genCustomArgs(target)})`
    case 'struct':
      // Offsets to the same struct give the same object, unless it takes
      // args, which may differ
      if (target.args) {
        return `read${target.name}(r_.subtable(${offset})${genReadArgs(target)})`
      }
      return `r_.follow(${offset}, read${target.name})`
    case 'versioned':
      return `r_.follow(${offset}, read${target.name})`
    case 'array':
      if (typeof target.count === 'string') {
        return `r_.subtable(${offset}).array(${target.count}, ${genArrayElementReader(target)})`
      }
      return `((r_: Reader) => ${genArrayReadExpr(target)})(r_.subtable(${offset}))`
    case 'bytes': {
      if (field.length !== undefined) {
        return `r_.subtable(${offset}, ${field.length}).u8Array()`
      }
      const count = typeof target.count === 'number' ? target.count : ''
      return `r_.subtable(${offset}).u8Array(${count})`
    }
    default:
      return unhandled(target)
  }
}

function genReturnFields(fields: Record<string, FieldDef>, indent: string) {
  return keptFields(fields)
    .map(([name, field]) =>
      isSpread(field) ? `${indent}...${name},` : `${indent}${name},`,
    )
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
  switch (field.kind) {
    case 'primitive':
    case 'length':
    case 'computed':
      return `r_.${typeToFn(field.type)}()`
    case 'bytes':
      return genBytesReadExpr(field)
    case 'array':
      return genArrayReadExpr(field)
    case 'flags':
    case 'versioned':
      return `read${field.name}(r_)`
    case 'struct':
      return `read${field.name}(r_${genReadArgs(field)})`
    case 'custom':
      return `read${field.name}(r_${genCustomArgs(field)})`
    case 'when': {
      const empty =
        field.field.kind === 'bytes' ? 'new Uint8Array()'
        : field.field.kind === 'array' ? '[]'
        : 'undefined'
      return `${readCond(field.cond)} ? ${genFieldReadExpr(field.field)} : ${empty}`
    }
    case 'select': {
      const cases = field.cases.map(
        ([cond, type]) => `${readCond(cond)} ? r_.${typeToFn(type.type)}() : `,
      )
      return `${cases.join('')}r_.${typeToFn(field.otherwise.type)}()`
    }
    // Read by genReadLines
    case 'reserved':
    case 'fixed':
    case 'offset':
      throw new Error(`unreachable: ${field.kind} fields are read inline`)
    default:
      return unhandled(field)
  }
}

/** A condition as readers evaluate it, over the locals they've read. */
function readCond(cond: string) {
  return `(${cond.replace(/\$(\w+)/g, '$1')})`
}

/**
 * A condition as writers evaluate it, over the data they're given, and the
 * args of the struct being written.
 */
function writeCond(cond: string) {
  return cond.replace(/\$(\w+)/g, (_, id: string) =>
    writerArgs.has(id) ? id : `d_.${id}`,
  )
}

/** The args readers pass to a nested struct's reader, after the reader. */
function genReadArgs(struct: StructDef) {
  return Object.values(struct.passed ?? {})
    .map((expr) => `, ${expr.replace(/\$(\w+)/g, '$1')}`)
    .join('')
}

/** The args writers pass to a nested struct's writer, after the data. */
function genWriteArgs(struct: StructDef) {
  return Object.values(struct.passed ?? {})
    .map((expr) => `, ${writeCond(expr)}`)
    .join('')
}

/** The args readers pass to a custom field's reader, after the reader. */
function genCustomArgs(field: CustomDef) {
  return field.args.map((arg) => `, ${arg}`).join('')
}

function genArrayReadExpr(field: ArrayDef): string {
  const { count, element } = field
  let n: string
  if (typeof count === 'string') {
    n = count
  } else if (count.kind === 'leadingCount') {
    n = `r_.${typeToFn(count.type)}()`
  } else if (count.kind === 'whileFlag') {
    return `r_.arrayWhile(${genArrayElementReader(field)}, (item) => item.${count.field}.${count.flag})`
  } else {
    const size = elementSize(element)
    if (size === null) {
      throw new Error(
        `s.toEnd needs elements of a fixed size, but ${element.kind === 'struct' ? element.name : 'the element'} varies`,
      )
    }
    n = countToEnd(size)
  }
  if (element.kind === 'offset') {
    // Read the offsets, then follow them from the table they're in
    const target = genOffsetTargetRead(element, 'o_')
    const follow = element.nullable ? `o_ ? ${target} : null` : target
    return `r_.array(${n}, (r_) => r_.${element.type}()).map((o_) => ${follow})`
  }
  return `r_.array(${n}, ${genArrayElementReader(field)})`
}

function genBytesReadExpr(field: BytesDef): string {
  const { count } = field
  if (typeof count !== 'object') return `r_.u8Array(${count})`
  if (count.kind === 'leadingCount') {
    return `r_.u8Array(r_.${typeToFn(count.type)}())`
  }
  return `r_.u8Array()`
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
  if (element.kind === 'offset') {
    throw new Error('Arrays of offsets need a count')
  }
  if (element.args) {
    return `(r_) => read${element.name}(r_${genReadArgs(element)})`
  }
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
  more?: MoreFlag,
): string[] {
  const length = Object.entries(fields).find(([, f]) => f.kind === 'length')
  const genLines = (indent: string) => [
    ...(lead ? [`${indent}${lead}`] : []),
    ...genWriteLines(fields, indent, more),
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
    // Nested structs have a fixed size, but fieldSize leaves it out
    if (isVariableSize(field) || field.kind === 'struct') {
      throw new Error(`${name}: a length must follow fixed-size fields`)
    }
    at += fieldSize(field)
  }
  throw new Error(`${name}: not found`)
}

function genWriterInit(fields: Record<string, FieldDef>, baseSize: number) {
  // The size of offset targets isn't known up front
  const size = hasOffsets(fields) ? null : computeWriterSize(fields, baseSize)
  return `new ${useImport('Writer')}(${size ?? ''})`
}

/**
 * Whether writing these fields writes offsets into the current table,
 * including from structs read inline. Offset targets are tables of their
 * own, so their offsets don't count.
 */
function hasOffsets(fields: Record<string, FieldDef>): boolean {
  return Object.values(fields).some((field) => {
    switch (field.kind) {
      case 'when':
        return hasOffsets({ inner: field.field })
      case 'offset':
        return true
      case 'struct':
        return hasOffsets(field.fields)
      case 'versioned':
        return field.variants.some((v) => hasOffsets(v.struct.fields))
      case 'array':
        return (
          field.element.kind === 'offset' ||
          (field.element.kind === 'struct' && hasOffsets(field.element.fields))
        )
      default:
        return false
    }
  })
}

/**
 * Structs inside other structs write into their parent's writer instead of
 * returning their own buffer.
 */
function genNestedStructWriter(def: StructDef, more?: MoreFlag) {
  assertNoDefaults(def.name, def.fields)
  const args = Object.entries(def.args ?? {})
  writerArgs = new Set(args.map(([name]) => name))
  try {
    const body = genStructWrite(def.fields, '  ', false, undefined, more).join(
      '\n',
    )
    // Writers needn't use every arg: readers may need one only for a field
    // writers take from the data
    const params =
      args
        .map(([name, arg]) => {
          const used = new RegExp(`\\b${name}\\b`).test(body)
          return `, ${used ? '' : '_'}${name}: ${fieldToTs(arg)}`
        })
        .join('') + (more ? `, more_: boolean` : '')
    return `\
export function write${def.name}(w_: ${useImport('type Writer')}, d_: ${def.name}${params}): void {
${body}
}`
  } finally {
    writerArgs = new Set()
  }
}

/**
 * Writes each field of `d`. With `more`, the struct's elements are read
 * with s.whileFlag, and the flag is written from `more_`.
 */
function genWriteLines(
  fields: Record<string, FieldDef>,
  indent: string,
  more?: MoreFlag,
) {
  const derived = getDerivedFields(fields)
  const lines = Object.entries(fields).map(([name, field]) => {
    switch (field.kind) {
      case 'reserved':
        return `${indent}w_.skip(${field.bytes})`
      case 'bytes':
        return genBytesWrite(field, `d_.${name}`, indent)
      case 'fixed':
        return `${indent}w_.${typeToFn(field.type)}(${formatValue(field.value)})`
      case 'array':
        return genArrayWrite(field, `d_.${name}`, indent)
      case 'flags': {
        const value = `d_.${name}.value`
        if (more?.field !== name) {
          return `${indent}w_.${typeToFn(field.type)}(${value})`
        }
        const bit = `0x${(2 ** more.bit).toString(16)}`
        return `${indent}w_.${typeToFn(field.type)}(more_ ? ${value} | ${bit} : ${value} & ~${bit})`
      }
      case 'custom': {
        const ref = field.spread ? 'd_' : `d_.${name}`
        return `${indent}write${field.name}(w_, ${ref})`
      }
      case 'when':
        return genWhenWrite(field, name, indent)
      case 'select':
        return genSelectWrite(field, name, indent)
      case 'struct':
        return `${indent}write${field.name}(w_, d_.${name}${genWriteArgs(field)})`
      case 'versioned':
        return `${indent}write${field.name}(w_, d_.${name})`
      case 'offset':
        return genOffsetWrite(field, name, indent)
      case 'length':
        // Filled in once the struct is written
        return `${indent}w_.skip(${primitiveSize(field.type)})`
      case 'computed':
      case 'primitive': {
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
      }
      default:
        return unhandled(field)
    }
  })
  return mergeSkips(lines)
}

/** Writes the field if its condition holds, and checks it's empty if not. */
function genWhenWrite(field: WhenDef, name: string, indent: string) {
  const ref = `d_.${name}`
  const inner = field.field
  const cond = field.cond.replaceAll('$', '')
  const onlyWhen = JSON.stringify(`${name} is only written when ${cond}`)
  if (inner.kind === 'bytes' || inner.kind === 'array') {
    const write =
      inner.kind === 'bytes' ?
        genBytesWrite(inner, ref, indent + '  ')
      : genArrayWrite(inner, ref, indent + '  ')
    return `\
${indent}if (${writeCond(field.cond)}) {
${write}
${indent}} else if (${ref}.length) {
${indent}  throw new Error(${onlyWhen})
${indent}}`
  }
  // A local, which the check narrows, even in offset callbacks
  const inner2 = indent + '  '
  const needed = JSON.stringify(`${name} is needed when ${cond}`)
  return `\
${indent}if (${writeCond(field.cond)}) {
${inner2}const ${name} = ${ref}
${inner2}if (${name} === undefined) throw new Error(${needed})
${genValueWrite(inner, name, inner2)}
${indent}} else if (${ref} !== undefined) {
${indent}  throw new Error(${onlyWhen})
${indent}}`
}

/**
 * Writes `ref`, a value of `field`, which is a single value: not an array,
 * bytes, or a field writers derive.
 */
function genValueWrite(
  field: Exclude<FieldDef, WhenDef>,
  ref: string,
  indent: string,
): string {
  switch (field.kind) {
    case 'primitive':
      return `${indent}w_.${typeToFn(field.type)}(${ref})`
    case 'flags':
      return `${indent}w_.${typeToFn(field.type)}(${ref}.value)`
    case 'struct':
      return `${indent}write${field.name}(w_, ${ref}${genWriteArgs(field)})`
    case 'versioned':
      return `${indent}write${field.name}(w_, ${ref})`
    case 'offset': {
      const reserve = genOffsetReserve(field, ref, indent)
      if (!field.nullable) return `${indent}${reserve}`
      return `${indent}if (${ref} === null) w_.${field.type}(0)\n${indent}else ${reserve}`
    }
    case 'reserved':
    case 'fixed':
    case 'bytes':
    case 'array':
    case 'length':
    case 'computed':
    case 'custom':
    case 'select':
      throw new Error(`s.when can't hold a ${field.kind} field`)
    default:
      return unhandled(field)
  }
}

/** Writes the field as the type of the first case whose condition holds. */
function genSelectWrite(field: SelectDef, name: string, indent: string) {
  const write = (type: PrimitiveDef) => `w_.${typeToFn(type.type)}(d_.${name})`
  const cases = field.cases.map(
    ([cond, type], i) =>
      `${indent}${i ? '} else ' : ''}if (${writeCond(cond)}) {\n${indent}  ${write(type)}`,
  )
  return `${cases.join('\n')}\n${indent}} else {\n${indent}  ${write(field.otherwise)}\n${indent}}`
}

function genBytesWrite(field: BytesDef, ref: string, indent: string) {
  const { count } = field
  const write = `${indent}w_.buffer(${ref})`
  if (typeof count !== 'object' || count.kind !== 'leadingCount') return write
  return `${indent}w_.${typeToFn(count.type)}(${ref}.length)\n${write}`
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
  switch (target.kind) {
    case 'struct':
      write = `write${target.name}(w_, ${ref}${genWriteArgs(target)})`
      key = `, ${ref}`
      break
    case 'versioned':
    case 'custom':
      write = `write${target.name}(w_, ${ref})`
      key = `, ${ref}`
      break
    case 'bytes':
      write = `w_.buffer(${ref})`
      break
    case 'array':
      write = `{\n${genArrayWrite(target, ref, indent + '  ')}\n${indent}}`
      break
    default:
      return unhandled(target)
  }
  const bits = primitiveSize(field.type) * 8
  if (field.separate) write = `w_.table(() => ${write})`
  return `w_.offset${bits}((w_) => ${write}${key})`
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
  if (isWhileFlag(count)) {
    // Each element but the last says another follows
    return `\
${indent}for (let i = 0; i < ${ref}.length; ++i) {
${indent}  write${(element as StructDef).name}(w_, ${ref}[i]${genWriteArgs(element as StructDef)}, i < ${ref}.length - 1)
${indent}}`
  }
  // An array counted by an arg has its count stored elsewhere, so its length
  // must match it
  const check =
    typeof count === 'string' && writerArgs.has(count) ?
      `${indent}if (${ref}.length !== ${count}) {\n${indent}  throw new Error(\`${ref.replace(/^d_\./, '')} has \${${ref}.length} items, but ${count} is \${${count}}\`)\n${indent}}\n`
    : ''
  return check + genCountedArrayWrite(field, ref, indent)
}

/** Writes an array's elements. */
function genCountedArrayWrite(
  field: ArrayDef,
  ref: string,
  indent: string,
): string {
  const { element } = field
  if (element.kind === 'primitive' && WRITER_ARRAY_TYPES.has(element.type)) {
    return `${indent}w_.array('${element.type}', ${ref})`
  }
  if (element.kind === 'offset') {
    const reserve = genOffsetReserve(element, 'item', indent + '  ')
    const write =
      element.nullable ?
        `if (item === null) w_.${element.type}(0)\n${indent}  else ${reserve}`
      : reserve
    return `${indent}for (const item of ${ref}) {\n${indent}  ${write}\n${indent}}`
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
  if (element.kind === 'offset') throw new Error('unreachable: offsets')
  return `write${element.name}(w_, item${genWriteArgs(element)})`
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
  return `export interface ${variant.struct.name}${genExtends(variant.struct.fields)} {\n  ${def.field}: ${formatLead(def, variant.version)}\n${fields}\n}`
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
      throw new Error(\`Unknown ${def.name} ${lead}: ${lead !== 'version' ? `\${${lead}}` : `\${${useImport('toHex')}(${lead}, ${primitiveSize(def.versionType)})}`}\`)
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
export function write${def.name}(w_: ${useImport('type Writer')}, d_: ${def.name}): void {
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
  if (def.field !== 'version') return String(value)
  return formatVersionHex(value, def.versionType)
}

function formatVersionHex(value: number, type: PrimitiveType): string {
  const digits = primitiveSize(type) * 2
  return `0x${value.toString(16).padStart(digits, '0')}`
}

// ---- Match generation -------------------------------------------------------

function genMatchCode(def: MatchDef) {
  const lead: Record<string, PrimitiveDef> = {
    [def.field]: { kind: 'primitive', type: def.type },
  }
  for (const v of def.variants) {
    assertNoDefaults(v.struct.name, v.struct.fields)
    validateCounts(v.struct.name, v.struct.fields, lead)
  }
  const interfaces = def.variants.map((v) => {
    const fields = genInterfaceFields(v.struct.fields)
    return `export interface ${v.struct.name}${genExtends(v.struct.fields)} {\n  type: '${v.tag}'\n${fields}\n}`
  })
  const union = `export type ${def.name} = ${def.variants.map((v) => v.struct.name).join(' | ')}`
  return [...interfaces, union, genMatchReader(def), genMatchWriter(def)].join(
    '\n\n',
  )
}

function genMatchReader(def: MatchDef) {
  const lead = def.field
  const cases = def.variants.map((v) => {
    const cond = v.when.replace(/\$(\w+)/g, '$1')
    const lines = genReadLines(v.struct.fields, '    ')
    const returnFields = genReturnFields(v.struct.fields, '      ')
    return `  if (${cond}) {\n${lines.join('\n')}\n    return {\n      type: '${v.tag}',\n${returnFields}\n    }\n  }`
  })

  return `\
export function read${def.name}(r_: Reader): ${def.name} {
  const ${lead} = r_.${typeToFn(def.type)}()
${cases.join('\n')}
  throw new Error(\`Unknown ${def.name} ${lead}: \${${lead}}\`)
}`
}

function genMatchWriter(def: MatchDef) {
  const cases = def.variants.map((v) => {
    const lead = `w_.${typeToFn(def.type)}(${writeCond(v.write)})`
    const lines = genStructWrite(v.struct.fields, '      ', false, lead)
    return `    case '${v.tag}': {\n${lines.join('\n')}\n      return\n    }`
  })

  return `\
export function write${def.name}(w_: ${useImport('type Writer')}, d_: ${def.name}): void {
  switch (d_.type) {
${cases.join('\n')}
    default:
      throw new Error(\`Unknown ${def.name} type\`)
  }
}`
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
  const w_ = new ${useImport('Writer')}(size)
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
  switch (field.kind) {
    case 'reserved':
      return `w_.skip(${field.bytes})`
    case 'bytes':
      return `w_.buffer(${ref})`
    case 'fixed':
      return `w_.${typeToFn(field.type)}(${formatValue(field.value)})`
    case 'flags':
      return `w_.${typeToFn(field.type)}(write${field.name}(${ref}))`
    case 'struct':
      return `write${field.name}(w_, ${ref})`
    case 'array':
      return genArrayWrite(field, ref, '')
    case 'primitive':
    case 'offset':
    case 'length':
    case 'computed':
      return `w_.${typeToFn(field.type)}(${ref})`
    case 'custom':
    case 'when':
    case 'select':
    case 'versioned':
      throw new Error(
        `${name}: s.${field.kind} isn't supported in additive tables`,
      )
    default:
      return unhandled(field)
  }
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
  const w_ = new ${useImport('Writer')}(${computeWriterSize({ d: field }, 0)!.replace('d_.d.', 'd_.')})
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
  switch (field.kind) {
    case 'reserved':
      return 'never'
    case 'bytes':
      return 'Uint8Array'
    case 'flags':
    case 'struct':
    case 'versioned':
    case 'custom':
      return field.name
    case 'array': {
      const element = fieldToTs(field.element)
      return element.includes(' ') ? `(${element})[]` : `${element}[]`
    }
    case 'offset':
      return fieldToTs(field.target) + (field.nullable ? ' | null' : '')
    case 'when':
      return fieldToTs(field.field)
    case 'select': {
      const types = [...field.cases.map(([, type]) => type), field.otherwise]
      return [...new Set(types.map((type) => fieldToTs(type)))].join(' | ')
    }
    case 'primitive':
      return field.tsType?.name ?? primitiveToTs(field.type)
    case 'fixed':
    case 'length':
    case 'computed':
      return primitiveToTs(field.type)
    default:
      return unhandled(field)
  }
}

/** The type a field holds, through arrays, offsets and conditions. */
function innerType(field: FieldDef | VersionedDef): FieldDef | VersionedDef {
  switch (field.kind) {
    case 'offset':
      return innerType(field.target)
    case 'when':
      return innerType(field.field)
    case 'array':
      return innerType(field.element)
    default:
      return field
  }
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
function elementSize(el: ArrayElement): number | null {
  if (el.kind !== 'struct') return primitiveSize(el.type)
  let size = 0
  for (const field of Object.values(el.fields)) {
    if (isVariableSize(field)) return null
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
    if (OPAQUE_SIZE_KINDS.has(field.kind)) return null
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

/**
 * Kinds of fields whose size depends on the data in ways only their readers
 * know, unlike arrays and bytes, whose size is their length.
 */
const OPAQUE_SIZE_KINDS: ReadonlySet<FieldDef['kind']> = new Set([
  'versioned',
  'custom',
  'when',
  'select',
])

/** Whether a field's size depends on the data. */
function isVariableSize(field: FieldDef) {
  return (
    OPAQUE_SIZE_KINDS.has(field.kind) ||
    field.kind === 'array' ||
    (field.kind === 'bytes' && typeof field.count !== 'number')
  )
}

/** The fixed part of a field's size, leaving out arrays and the like. */
function fieldSize(field: FieldDef): number {
  switch (field.kind) {
    case 'reserved':
      return field.bytes
    case 'bytes': {
      const { count } = field
      if (typeof count === 'number') return count
      return typeof count === 'object' && count.kind === 'leadingCount' ?
          primitiveSize(count.type)
        : 0
    }
    case 'primitive':
    case 'fixed':
    case 'flags':
    case 'offset':
    case 'length':
    case 'computed':
      return primitiveSize(field.type)
    case 'struct':
    case 'array':
    case 'versioned':
    case 'custom':
    case 'when':
    case 'select':
      return 0
    default:
      return unhandled(field)
  }
}

function formatValue(value: number | bigint | string): string {
  if (typeof value === 'bigint') return `${value}n`
  if (typeof value === 'string') return JSON.stringify(value)
  if (value > 0xff) return `0x${value.toString(16)}`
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

/**
 * Records that the generated code uses `name` from `@otfjs/buffer`, and
 * returns the name to write into it, so the two can't drift apart.
 */
function useImport(name: BufferImport): string {
  bufferImports.add(name)
  return name.replace(/^type /, '')
}

/** What to import from `@otfjs/buffer`, sorted as the linter sorts it. */
function genBufferImports(): string {
  const names = ['type Reader']
  // A Writer used as a value covers its use as a type
  if (bufferImports.has('Writer')) names.push('Writer')
  else if (bufferImports.has('type Writer')) names.push('type Writer')
  if (bufferImports.has('toHex')) names.push('toHex')
  const key = (name: string) => name.replace(/^type /, '').toLowerCase()
  return names.sort((a, b) => key(a).localeCompare(key(b))).join(', ')
}

/**
 * For the default case of a switch that handles every kind: it doesn't
 * compile once a new kind is added and not handled, and throws if a value
 * the types don't allow gets through.
 */
function unhandled(value: never): never {
  throw new Error(`unhandled kind: ${(value as { kind: string }).kind}`)
}
