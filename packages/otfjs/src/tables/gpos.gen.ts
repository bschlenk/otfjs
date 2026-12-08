// This file is auto-generated from src/tables/schema/gpos.ts.
// Run `pnpm generate` to regenerate. Do not edit manually.
import { type Reader, toHex, Writer } from '@otfjs/buffer'

import {
  type FeatureParams,
  readFeatureParams,
  writeFeatureParams,
} from '../layout/feature-params.js'

export class LookupFlag {
  value: number

  constructor(value = 0) {
    this.value = value
  }

  get rightToLeft(): boolean {
    return (this.value & 0x1) !== 0
  }

  set rightToLeft(on: boolean) {
    this.value = on ? this.value | 0x1 : this.value & ~0x1
  }

  get ignoreBaseGlyphs(): boolean {
    return (this.value & 0x2) !== 0
  }

  set ignoreBaseGlyphs(on: boolean) {
    this.value = on ? this.value | 0x2 : this.value & ~0x2
  }

  get ignoreLigatures(): boolean {
    return (this.value & 0x4) !== 0
  }

  set ignoreLigatures(on: boolean) {
    this.value = on ? this.value | 0x4 : this.value & ~0x4
  }

  get ignoreMarks(): boolean {
    return (this.value & 0x8) !== 0
  }

  set ignoreMarks(on: boolean) {
    this.value = on ? this.value | 0x8 : this.value & ~0x8
  }

  get useMarkFilteringSet(): boolean {
    return (this.value & 0x10) !== 0
  }

  set useMarkFilteringSet(on: boolean) {
    this.value = on ? this.value | 0x10 : this.value & ~0x10
  }

  get markAttachmentTypeMask(): number {
    return (this.value >> 8) & 0xff
  }

  set markAttachmentTypeMask(n: number) {
    this.value = (this.value & ~(0xff << 8)) | ((n & 0xff) << 8)
  }

  toJSON() {
    return {
      value: this.value,
      rightToLeft: this.rightToLeft,
      ignoreBaseGlyphs: this.ignoreBaseGlyphs,
      ignoreLigatures: this.ignoreLigatures,
      ignoreMarks: this.ignoreMarks,
      useMarkFilteringSet: this.useMarkFilteringSet,
      markAttachmentTypeMask: this.markAttachmentTypeMask,
    }
  }
}

export function readLookupFlag(r_: Reader): LookupFlag {
  return new LookupFlag(r_.u16())
}

export class ValueFormat {
  value: number

  constructor(value = 0) {
    this.value = value
  }

  get xPlacement(): boolean {
    return (this.value & 0x1) !== 0
  }

  set xPlacement(on: boolean) {
    this.value = on ? this.value | 0x1 : this.value & ~0x1
  }

  get yPlacement(): boolean {
    return (this.value & 0x2) !== 0
  }

  set yPlacement(on: boolean) {
    this.value = on ? this.value | 0x2 : this.value & ~0x2
  }

  get xAdvance(): boolean {
    return (this.value & 0x4) !== 0
  }

  set xAdvance(on: boolean) {
    this.value = on ? this.value | 0x4 : this.value & ~0x4
  }

  get yAdvance(): boolean {
    return (this.value & 0x8) !== 0
  }

  set yAdvance(on: boolean) {
    this.value = on ? this.value | 0x8 : this.value & ~0x8
  }

  get xPlaDevice(): boolean {
    return (this.value & 0x10) !== 0
  }

  set xPlaDevice(on: boolean) {
    this.value = on ? this.value | 0x10 : this.value & ~0x10
  }

  get yPlaDevice(): boolean {
    return (this.value & 0x20) !== 0
  }

  set yPlaDevice(on: boolean) {
    this.value = on ? this.value | 0x20 : this.value & ~0x20
  }

  get xAdvDevice(): boolean {
    return (this.value & 0x40) !== 0
  }

  set xAdvDevice(on: boolean) {
    this.value = on ? this.value | 0x40 : this.value & ~0x40
  }

  get yAdvDevice(): boolean {
    return (this.value & 0x80) !== 0
  }

  set yAdvDevice(on: boolean) {
    this.value = on ? this.value | 0x80 : this.value & ~0x80
  }

  toJSON() {
    return {
      value: this.value,
      xPlacement: this.xPlacement,
      yPlacement: this.yPlacement,
      xAdvance: this.xAdvance,
      yAdvance: this.yAdvance,
      xPlaDevice: this.xPlaDevice,
      yPlaDevice: this.yPlaDevice,
      xAdvDevice: this.xAdvDevice,
      yAdvDevice: this.yAdvDevice,
    }
  }
}

export function readValueFormat(r_: Reader): ValueFormat {
  return new ValueFormat(r_.u16())
}

export interface GposTable10 {
  version: 0x00010000
  scriptList: ScriptList | null
  featureList: FeatureList | null
  lookupList: LookupList | null
}

export interface GposTable11 {
  version: 0x00010001
  scriptList: ScriptList | null
  featureList: FeatureList | null
  lookupList: LookupList | null
  featureVariations: FeatureVariations | null
}

export type GposTable = GposTable10 | GposTable11

export function readGposTable(r_: Reader): GposTable {
  const version = r_.u32()
  switch (version) {
    case 0x00010000: {
      const scriptListOffset = r_.u16()
      const featureListOffset = r_.u16()
      const lookupListOffset = r_.u16()
      const scriptList =
        scriptListOffset ? r_.follow(scriptListOffset, readScriptList) : null
      const featureList =
        featureListOffset ? r_.follow(featureListOffset, readFeatureList) : null
      const lookupList =
        lookupListOffset ? r_.follow(lookupListOffset, readLookupList) : null
      return {
        version,
        scriptList,
        featureList,
        lookupList,
      }
    }
    case 0x00010001: {
      const scriptListOffset = r_.u16()
      const featureListOffset = r_.u16()
      const lookupListOffset = r_.u16()
      const featureVariationsOffset = r_.u32()
      const scriptList =
        scriptListOffset ? r_.follow(scriptListOffset, readScriptList) : null
      const featureList =
        featureListOffset ? r_.follow(featureListOffset, readFeatureList) : null
      const lookupList =
        lookupListOffset ? r_.follow(lookupListOffset, readLookupList) : null
      const featureVariations =
        featureVariationsOffset ?
          r_.follow(featureVariationsOffset, readFeatureVariations)
        : null
      return {
        version,
        scriptList,
        featureList,
        lookupList,
        featureVariations,
      }
    }
    default:
      throw new Error(`Unknown GposTable version: ${toHex(version, 4)}`)
  }
}

export function writeGposTable(d_: GposTable): Uint8Array {
  switch (d_.version) {
    case 0x00010000: {
      const w_ = new Writer()
      w_.table(() => {
        w_.u32(d_.version)
        if (d_.scriptList === null) {
          w_.u16(0)
        } else {
          const scriptList = d_.scriptList
          w_.offset16((w_) => writeScriptList(w_, scriptList), scriptList)
        }
        if (d_.featureList === null) {
          w_.u16(0)
        } else {
          const featureList = d_.featureList
          w_.offset16((w_) => writeFeatureList(w_, featureList), featureList)
        }
        if (d_.lookupList === null) {
          w_.u16(0)
        } else {
          const lookupList = d_.lookupList
          w_.offset16((w_) => writeLookupList(w_, lookupList), lookupList)
        }
      })
      return w_.toBuffer()
    }
    case 0x00010001: {
      const w_ = new Writer()
      w_.table(() => {
        w_.u32(d_.version)
        if (d_.scriptList === null) {
          w_.u16(0)
        } else {
          const scriptList = d_.scriptList
          w_.offset16((w_) => writeScriptList(w_, scriptList), scriptList)
        }
        if (d_.featureList === null) {
          w_.u16(0)
        } else {
          const featureList = d_.featureList
          w_.offset16((w_) => writeFeatureList(w_, featureList), featureList)
        }
        if (d_.lookupList === null) {
          w_.u16(0)
        } else {
          const lookupList = d_.lookupList
          w_.offset16((w_) => writeLookupList(w_, lookupList), lookupList)
        }
        if (d_.featureVariations === null) {
          w_.u32(0)
        } else {
          const featureVariations = d_.featureVariations
          w_.offset32(
            (w_) => writeFeatureVariations(w_, featureVariations),
            featureVariations,
          )
        }
      })
      return w_.toBuffer()
    }
    default:
      throw new Error(`Unknown GposTable version`)
  }
}

export interface ScriptList {
  scriptRecords: ScriptRecord[]
}

export function readScriptList(r_: Reader): ScriptList {
  const scriptCount = r_.u16()
  const scriptRecords = r_.array(scriptCount, readScriptRecord)

  return {
    scriptRecords,
  }
}

export function writeScriptList(w_: Writer, d_: ScriptList): void {
  w_.u16(d_.scriptRecords.length)
  for (const item of d_.scriptRecords) {
    writeScriptRecord(w_, item)
  }
}

export interface ScriptRecord {
  scriptTag: string
  script: Script
}

export function readScriptRecord(r_: Reader): ScriptRecord {
  const scriptTag = r_.tag()
  const scriptOffset = r_.u16()
  const script = r_.follow(scriptOffset, readScript)

  return {
    scriptTag,
    script,
  }
}

export function writeScriptRecord(w_: Writer, d_: ScriptRecord): void {
  w_.tag(d_.scriptTag)
  w_.offset16((w_) => writeScript(w_, d_.script), d_.script)
}

export interface Script {
  defaultLangSys: LangSys | null
  langSysRecords: LangSysRecord[]
}

export function readScript(r_: Reader): Script {
  const defaultLangSysOffset = r_.u16()
  const langSysCount = r_.u16()
  const langSysRecords = r_.array(langSysCount, readLangSysRecord)
  const defaultLangSys =
    defaultLangSysOffset ? r_.follow(defaultLangSysOffset, readLangSys) : null

  return {
    defaultLangSys,
    langSysRecords,
  }
}

export function writeScript(w_: Writer, d_: Script): void {
  if (d_.defaultLangSys === null) {
    w_.u16(0)
  } else {
    const defaultLangSys = d_.defaultLangSys
    w_.offset16((w_) => writeLangSys(w_, defaultLangSys), defaultLangSys)
  }
  w_.u16(d_.langSysRecords.length)
  for (const item of d_.langSysRecords) {
    writeLangSysRecord(w_, item)
  }
}

export interface LangSys {
  requiredFeatureIndex: number
  featureIndices: number[]
}

export function readLangSys(r_: Reader): LangSys {
  r_.skip(2)
  const requiredFeatureIndex = r_.u16()
  const featureIndexCount = r_.u16()
  const featureIndices = r_.array(featureIndexCount, (r_) => r_.u16())

  return {
    requiredFeatureIndex,
    featureIndices,
  }
}

export function writeLangSys(w_: Writer, d_: LangSys): void {
  w_.skip(2)
  w_.u16(d_.requiredFeatureIndex)
  w_.u16(d_.featureIndices.length)
  w_.array('u16', d_.featureIndices)
}

export interface LangSysRecord {
  langSysTag: string
  langSys: LangSys
}

export function readLangSysRecord(r_: Reader): LangSysRecord {
  const langSysTag = r_.tag()
  const langSysOffset = r_.u16()
  const langSys = r_.follow(langSysOffset, readLangSys)

  return {
    langSysTag,
    langSys,
  }
}

export function writeLangSysRecord(w_: Writer, d_: LangSysRecord): void {
  w_.tag(d_.langSysTag)
  w_.offset16((w_) => writeLangSys(w_, d_.langSys), d_.langSys)
}

export interface FeatureList {
  featureRecords: FeatureRecord[]
}

export function readFeatureList(r_: Reader): FeatureList {
  const featureCount = r_.u16()
  const featureRecords = r_.array(featureCount, readFeatureRecord)

  return {
    featureRecords,
  }
}

export function writeFeatureList(w_: Writer, d_: FeatureList): void {
  w_.u16(d_.featureRecords.length)
  for (const item of d_.featureRecords) {
    writeFeatureRecord(w_, item)
  }
}

export interface FeatureRecord {
  featureTag: string
  feature: Feature
}

export function readFeatureRecord(r_: Reader): FeatureRecord {
  const featureTag = r_.tag()
  const featureOffset = r_.u16()
  const feature = readFeature(r_.subtable(featureOffset), featureTag)

  return {
    featureTag,
    feature,
  }
}

export function writeFeatureRecord(w_: Writer, d_: FeatureRecord): void {
  w_.tag(d_.featureTag)
  w_.offset16((w_) => writeFeature(w_, d_.feature, d_.featureTag), d_.feature)
}

export interface Feature {
  featureParams: FeatureParams | null
  lookupListIndices: number[]
}

export function readFeature(r_: Reader, featureTag: string): Feature {
  const featureParamsOffset = r_.u16()
  const lookupIndexCount = r_.u16()
  const lookupListIndices = r_.array(lookupIndexCount, (r_) => r_.u16())
  const featureParams =
    featureParamsOffset ?
      readFeatureParams(r_.subtable(featureParamsOffset), featureTag)
    : null

  return {
    featureParams,
    lookupListIndices,
  }
}

export function writeFeature(
  w_: Writer,
  d_: Feature,
  _featureTag: string,
): void {
  if (d_.featureParams === null) {
    w_.u16(0)
  } else {
    const featureParams = d_.featureParams
    w_.offset16((w_) => writeFeatureParams(w_, featureParams), featureParams)
  }
  w_.u16(d_.lookupListIndices.length)
  w_.array('u16', d_.lookupListIndices)
}

export interface LookupList {
  lookups: Lookup[]
}

export function readLookupList(r_: Reader): LookupList {
  const lookupCount = r_.u16()
  const lookups = r_
    .array(lookupCount, (r_) => r_.u16())
    .map((o_) => r_.follow(o_, readLookup))

  return {
    lookups,
  }
}

export function writeLookupList(w_: Writer, d_: LookupList): void {
  w_.u16(d_.lookups.length)
  for (const item of d_.lookups) {
    w_.offset16((w_) => writeLookup(w_, item), item)
  }
}

export interface SingleLookup {
  lookupType: 1
  lookupFlag: LookupFlag
  subtables: SinglePos[]
  markFilteringSet?: number
}

export interface PairLookup {
  lookupType: 2
  lookupFlag: LookupFlag
  subtables: PairPos[]
  markFilteringSet?: number
}

export interface CursiveLookup {
  lookupType: 3
  lookupFlag: LookupFlag
  subtables: CursivePos[]
  markFilteringSet?: number
}

export interface MarkBaseLookup {
  lookupType: 4
  lookupFlag: LookupFlag
  subtables: MarkBasePos[]
  markFilteringSet?: number
}

export interface MarkLigLookup {
  lookupType: 5
  lookupFlag: LookupFlag
  subtables: MarkLigPos[]
  markFilteringSet?: number
}

export interface MarkMarkLookup {
  lookupType: 6
  lookupFlag: LookupFlag
  subtables: MarkMarkPos[]
  markFilteringSet?: number
}

export interface ContextLookup {
  lookupType: 7
  lookupFlag: LookupFlag
  subtables: SequenceContext[]
  markFilteringSet?: number
}

export interface ChainedContextLookup {
  lookupType: 8
  lookupFlag: LookupFlag
  subtables: ChainedSequenceContext[]
  markFilteringSet?: number
}

export interface ExtensionLookup {
  lookupType: 9
  lookupFlag: LookupFlag
  subtables: ExtensionPos[]
  markFilteringSet?: number
}

export type Lookup =
  | SingleLookup
  | PairLookup
  | CursiveLookup
  | MarkBaseLookup
  | MarkLigLookup
  | MarkMarkLookup
  | ContextLookup
  | ChainedContextLookup
  | ExtensionLookup

export function readLookup(r_: Reader): Lookup {
  const lookupType = r_.u16()
  switch (lookupType) {
    case 1: {
      const lookupFlag = readLookupFlag(r_)
      const subTableCount = r_.u16()
      const subtables = r_
        .array(subTableCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readSinglePos))
      const markFilteringSet =
        lookupFlag.useMarkFilteringSet ? r_.u16() : undefined
      return {
        lookupType,
        lookupFlag,
        subtables,
        markFilteringSet,
      }
    }
    case 2: {
      const lookupFlag = readLookupFlag(r_)
      const subTableCount = r_.u16()
      const subtables = r_
        .array(subTableCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readPairPos))
      const markFilteringSet =
        lookupFlag.useMarkFilteringSet ? r_.u16() : undefined
      return {
        lookupType,
        lookupFlag,
        subtables,
        markFilteringSet,
      }
    }
    case 3: {
      const lookupFlag = readLookupFlag(r_)
      const subTableCount = r_.u16()
      const subtables = r_
        .array(subTableCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readCursivePos))
      const markFilteringSet =
        lookupFlag.useMarkFilteringSet ? r_.u16() : undefined
      return {
        lookupType,
        lookupFlag,
        subtables,
        markFilteringSet,
      }
    }
    case 4: {
      const lookupFlag = readLookupFlag(r_)
      const subTableCount = r_.u16()
      const subtables = r_
        .array(subTableCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readMarkBasePos))
      const markFilteringSet =
        lookupFlag.useMarkFilteringSet ? r_.u16() : undefined
      return {
        lookupType,
        lookupFlag,
        subtables,
        markFilteringSet,
      }
    }
    case 5: {
      const lookupFlag = readLookupFlag(r_)
      const subTableCount = r_.u16()
      const subtables = r_
        .array(subTableCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readMarkLigPos))
      const markFilteringSet =
        lookupFlag.useMarkFilteringSet ? r_.u16() : undefined
      return {
        lookupType,
        lookupFlag,
        subtables,
        markFilteringSet,
      }
    }
    case 6: {
      const lookupFlag = readLookupFlag(r_)
      const subTableCount = r_.u16()
      const subtables = r_
        .array(subTableCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readMarkMarkPos))
      const markFilteringSet =
        lookupFlag.useMarkFilteringSet ? r_.u16() : undefined
      return {
        lookupType,
        lookupFlag,
        subtables,
        markFilteringSet,
      }
    }
    case 7: {
      const lookupFlag = readLookupFlag(r_)
      const subTableCount = r_.u16()
      const subtables = r_
        .array(subTableCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readSequenceContext))
      const markFilteringSet =
        lookupFlag.useMarkFilteringSet ? r_.u16() : undefined
      return {
        lookupType,
        lookupFlag,
        subtables,
        markFilteringSet,
      }
    }
    case 8: {
      const lookupFlag = readLookupFlag(r_)
      const subTableCount = r_.u16()
      const subtables = r_
        .array(subTableCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readChainedSequenceContext))
      const markFilteringSet =
        lookupFlag.useMarkFilteringSet ? r_.u16() : undefined
      return {
        lookupType,
        lookupFlag,
        subtables,
        markFilteringSet,
      }
    }
    case 9: {
      const lookupFlag = readLookupFlag(r_)
      const subTableCount = r_.u16()
      const subtables = r_
        .array(subTableCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readExtensionPos))
      const markFilteringSet =
        lookupFlag.useMarkFilteringSet ? r_.u16() : undefined
      return {
        lookupType,
        lookupFlag,
        subtables,
        markFilteringSet,
      }
    }
    default:
      throw new Error(`Unknown Lookup lookupType: ${lookupType}`)
  }
}

export function writeLookup(w_: Writer, d_: Lookup): void {
  switch (d_.lookupType) {
    case 1: {
      w_.u16(d_.lookupType)
      w_.u16(d_.lookupFlag.value)
      w_.u16(d_.subtables.length)
      for (const item of d_.subtables) {
        w_.offset16((w_) => writeSinglePos(w_, item), item)
      }
      if (d_.lookupFlag.useMarkFilteringSet) {
        const markFilteringSet = d_.markFilteringSet
        if (markFilteringSet === undefined) {
          throw new Error(
            'markFilteringSet is needed when lookupFlag.useMarkFilteringSet',
          )
        }
        w_.u16(markFilteringSet)
      } else if (d_.markFilteringSet !== undefined) {
        throw new Error(
          'markFilteringSet is only written when lookupFlag.useMarkFilteringSet',
        )
      }
      return
    }
    case 2: {
      w_.u16(d_.lookupType)
      w_.u16(d_.lookupFlag.value)
      w_.u16(d_.subtables.length)
      for (const item of d_.subtables) {
        w_.offset16((w_) => writePairPos(w_, item), item)
      }
      if (d_.lookupFlag.useMarkFilteringSet) {
        const markFilteringSet = d_.markFilteringSet
        if (markFilteringSet === undefined) {
          throw new Error(
            'markFilteringSet is needed when lookupFlag.useMarkFilteringSet',
          )
        }
        w_.u16(markFilteringSet)
      } else if (d_.markFilteringSet !== undefined) {
        throw new Error(
          'markFilteringSet is only written when lookupFlag.useMarkFilteringSet',
        )
      }
      return
    }
    case 3: {
      w_.u16(d_.lookupType)
      w_.u16(d_.lookupFlag.value)
      w_.u16(d_.subtables.length)
      for (const item of d_.subtables) {
        w_.offset16((w_) => writeCursivePos(w_, item), item)
      }
      if (d_.lookupFlag.useMarkFilteringSet) {
        const markFilteringSet = d_.markFilteringSet
        if (markFilteringSet === undefined) {
          throw new Error(
            'markFilteringSet is needed when lookupFlag.useMarkFilteringSet',
          )
        }
        w_.u16(markFilteringSet)
      } else if (d_.markFilteringSet !== undefined) {
        throw new Error(
          'markFilteringSet is only written when lookupFlag.useMarkFilteringSet',
        )
      }
      return
    }
    case 4: {
      w_.u16(d_.lookupType)
      w_.u16(d_.lookupFlag.value)
      w_.u16(d_.subtables.length)
      for (const item of d_.subtables) {
        w_.offset16((w_) => writeMarkBasePos(w_, item), item)
      }
      if (d_.lookupFlag.useMarkFilteringSet) {
        const markFilteringSet = d_.markFilteringSet
        if (markFilteringSet === undefined) {
          throw new Error(
            'markFilteringSet is needed when lookupFlag.useMarkFilteringSet',
          )
        }
        w_.u16(markFilteringSet)
      } else if (d_.markFilteringSet !== undefined) {
        throw new Error(
          'markFilteringSet is only written when lookupFlag.useMarkFilteringSet',
        )
      }
      return
    }
    case 5: {
      w_.u16(d_.lookupType)
      w_.u16(d_.lookupFlag.value)
      w_.u16(d_.subtables.length)
      for (const item of d_.subtables) {
        w_.offset16((w_) => writeMarkLigPos(w_, item), item)
      }
      if (d_.lookupFlag.useMarkFilteringSet) {
        const markFilteringSet = d_.markFilteringSet
        if (markFilteringSet === undefined) {
          throw new Error(
            'markFilteringSet is needed when lookupFlag.useMarkFilteringSet',
          )
        }
        w_.u16(markFilteringSet)
      } else if (d_.markFilteringSet !== undefined) {
        throw new Error(
          'markFilteringSet is only written when lookupFlag.useMarkFilteringSet',
        )
      }
      return
    }
    case 6: {
      w_.u16(d_.lookupType)
      w_.u16(d_.lookupFlag.value)
      w_.u16(d_.subtables.length)
      for (const item of d_.subtables) {
        w_.offset16((w_) => writeMarkMarkPos(w_, item), item)
      }
      if (d_.lookupFlag.useMarkFilteringSet) {
        const markFilteringSet = d_.markFilteringSet
        if (markFilteringSet === undefined) {
          throw new Error(
            'markFilteringSet is needed when lookupFlag.useMarkFilteringSet',
          )
        }
        w_.u16(markFilteringSet)
      } else if (d_.markFilteringSet !== undefined) {
        throw new Error(
          'markFilteringSet is only written when lookupFlag.useMarkFilteringSet',
        )
      }
      return
    }
    case 7: {
      w_.u16(d_.lookupType)
      w_.u16(d_.lookupFlag.value)
      w_.u16(d_.subtables.length)
      for (const item of d_.subtables) {
        w_.offset16((w_) => writeSequenceContext(w_, item), item)
      }
      if (d_.lookupFlag.useMarkFilteringSet) {
        const markFilteringSet = d_.markFilteringSet
        if (markFilteringSet === undefined) {
          throw new Error(
            'markFilteringSet is needed when lookupFlag.useMarkFilteringSet',
          )
        }
        w_.u16(markFilteringSet)
      } else if (d_.markFilteringSet !== undefined) {
        throw new Error(
          'markFilteringSet is only written when lookupFlag.useMarkFilteringSet',
        )
      }
      return
    }
    case 8: {
      w_.u16(d_.lookupType)
      w_.u16(d_.lookupFlag.value)
      w_.u16(d_.subtables.length)
      for (const item of d_.subtables) {
        w_.offset16((w_) => writeChainedSequenceContext(w_, item), item)
      }
      if (d_.lookupFlag.useMarkFilteringSet) {
        const markFilteringSet = d_.markFilteringSet
        if (markFilteringSet === undefined) {
          throw new Error(
            'markFilteringSet is needed when lookupFlag.useMarkFilteringSet',
          )
        }
        w_.u16(markFilteringSet)
      } else if (d_.markFilteringSet !== undefined) {
        throw new Error(
          'markFilteringSet is only written when lookupFlag.useMarkFilteringSet',
        )
      }
      return
    }
    case 9: {
      w_.u16(d_.lookupType)
      w_.u16(d_.lookupFlag.value)
      w_.u16(d_.subtables.length)
      for (const item of d_.subtables) {
        w_.offset16((w_) => writeExtensionPos(w_, item), item)
      }
      if (d_.lookupFlag.useMarkFilteringSet) {
        const markFilteringSet = d_.markFilteringSet
        if (markFilteringSet === undefined) {
          throw new Error(
            'markFilteringSet is needed when lookupFlag.useMarkFilteringSet',
          )
        }
        w_.u16(markFilteringSet)
      } else if (d_.markFilteringSet !== undefined) {
        throw new Error(
          'markFilteringSet is only written when lookupFlag.useMarkFilteringSet',
        )
      }
      return
    }
    default:
      throw new Error(`Unknown Lookup lookupType`)
  }
}

export interface SinglePosFormat1 {
  posFormat: 1
  coverage: Coverage
  valueFormat: ValueFormat
  valueRecord: ValueRecord
}

export interface SinglePosFormat2 {
  posFormat: 2
  coverage: Coverage
  valueFormat: ValueFormat
  valueRecords: ValueRecord[]
}

export type SinglePos = SinglePosFormat1 | SinglePosFormat2

export function readSinglePos(r_: Reader): SinglePos {
  const posFormat = r_.u16()
  switch (posFormat) {
    case 1: {
      const coverageOffset = r_.u16()
      const valueFormat = readValueFormat(r_)
      const valueRecord = readValueRecord(r_, valueFormat)
      const coverage = r_.follow(coverageOffset, readCoverage)
      return {
        posFormat,
        coverage,
        valueFormat,
        valueRecord,
      }
    }
    case 2: {
      const coverageOffset = r_.u16()
      const valueFormat = readValueFormat(r_)
      const valueCount = r_.u16()
      const valueRecords = r_.array(valueCount, (r_) =>
        readValueRecord(r_, valueFormat),
      )
      const coverage = r_.follow(coverageOffset, readCoverage)
      return {
        posFormat,
        coverage,
        valueFormat,
        valueRecords,
      }
    }
    default:
      throw new Error(`Unknown SinglePos posFormat: ${posFormat}`)
  }
}

export function writeSinglePos(w_: Writer, d_: SinglePos): void {
  switch (d_.posFormat) {
    case 1: {
      w_.u16(d_.posFormat)
      w_.offset16((w_) => writeCoverage(w_, d_.coverage), d_.coverage)
      w_.u16(d_.valueFormat.value)
      writeValueRecord(w_, d_.valueRecord, d_.valueFormat)
      return
    }
    case 2: {
      w_.u16(d_.posFormat)
      w_.offset16((w_) => writeCoverage(w_, d_.coverage), d_.coverage)
      w_.u16(d_.valueFormat.value)
      w_.u16(d_.valueRecords.length)
      for (const item of d_.valueRecords) {
        writeValueRecord(w_, item, d_.valueFormat)
      }
      return
    }
    default:
      throw new Error(`Unknown SinglePos posFormat`)
  }
}

export interface CoverageFormat1 {
  coverageFormat: 1
  glyphArray: number[]
}

export interface CoverageFormat2 {
  coverageFormat: 2
  rangeRecords: RangeRecord[]
}

export type Coverage = CoverageFormat1 | CoverageFormat2

export function readCoverage(r_: Reader): Coverage {
  const coverageFormat = r_.u16()
  switch (coverageFormat) {
    case 1: {
      const glyphCount = r_.u16()
      const glyphArray = r_.array(glyphCount, (r_) => r_.u16())
      return {
        coverageFormat,
        glyphArray,
      }
    }
    case 2: {
      const rangeCount = r_.u16()
      const rangeRecords = r_.array(rangeCount, readRangeRecord)
      return {
        coverageFormat,
        rangeRecords,
      }
    }
    default:
      throw new Error(`Unknown Coverage coverageFormat: ${coverageFormat}`)
  }
}

export function writeCoverage(w_: Writer, d_: Coverage): void {
  switch (d_.coverageFormat) {
    case 1: {
      w_.u16(d_.coverageFormat)
      w_.u16(d_.glyphArray.length)
      w_.array('u16', d_.glyphArray)
      return
    }
    case 2: {
      w_.u16(d_.coverageFormat)
      w_.u16(d_.rangeRecords.length)
      for (const item of d_.rangeRecords) {
        writeRangeRecord(w_, item)
      }
      return
    }
    default:
      throw new Error(`Unknown Coverage coverageFormat`)
  }
}

export interface RangeRecord {
  startGlyphId: number
  endGlyphId: number
  startCoverageIndex: number
}

export function readRangeRecord(r_: Reader): RangeRecord {
  const startGlyphId = r_.u16()
  const endGlyphId = r_.u16()
  const startCoverageIndex = r_.u16()

  return {
    startGlyphId,
    endGlyphId,
    startCoverageIndex,
  }
}

export function writeRangeRecord(w_: Writer, d_: RangeRecord): void {
  w_.u16(d_.startGlyphId)
  w_.u16(d_.endGlyphId)
  w_.u16(d_.startCoverageIndex)
}

export interface ValueRecord {
  xPlacement?: number
  yPlacement?: number
  xAdvance?: number
  yAdvance?: number
  xPlaDevice?: Device | null
  yPlaDevice?: Device | null
  xAdvDevice?: Device | null
  yAdvDevice?: Device | null
}

export function readValueRecord(
  r_: Reader,
  valueFormat: ValueFormat,
): ValueRecord {
  const xPlacement = valueFormat.xPlacement ? r_.i16() : undefined
  const yPlacement = valueFormat.yPlacement ? r_.i16() : undefined
  const xAdvance = valueFormat.xAdvance ? r_.i16() : undefined
  const yAdvance = valueFormat.yAdvance ? r_.i16() : undefined
  const xPlaDeviceOffset = valueFormat.xPlaDevice ? r_.u16() : undefined
  const yPlaDeviceOffset = valueFormat.yPlaDevice ? r_.u16() : undefined
  const xAdvDeviceOffset = valueFormat.xAdvDevice ? r_.u16() : undefined
  const yAdvDeviceOffset = valueFormat.yAdvDevice ? r_.u16() : undefined
  const xPlaDevice =
    xPlaDeviceOffset === undefined ? undefined
    : xPlaDeviceOffset ? r_.follow(xPlaDeviceOffset, readDevice)
    : null
  const yPlaDevice =
    yPlaDeviceOffset === undefined ? undefined
    : yPlaDeviceOffset ? r_.follow(yPlaDeviceOffset, readDevice)
    : null
  const xAdvDevice =
    xAdvDeviceOffset === undefined ? undefined
    : xAdvDeviceOffset ? r_.follow(xAdvDeviceOffset, readDevice)
    : null
  const yAdvDevice =
    yAdvDeviceOffset === undefined ? undefined
    : yAdvDeviceOffset ? r_.follow(yAdvDeviceOffset, readDevice)
    : null

  return {
    xPlacement,
    yPlacement,
    xAdvance,
    yAdvance,
    xPlaDevice,
    yPlaDevice,
    xAdvDevice,
    yAdvDevice,
  }
}

export function writeValueRecord(
  w_: Writer,
  d_: ValueRecord,
  valueFormat: ValueFormat,
): void {
  if (valueFormat.xPlacement) {
    const xPlacement = d_.xPlacement
    if (xPlacement === undefined) {
      throw new Error('xPlacement is needed when valueFormat.xPlacement')
    }
    w_.i16(xPlacement)
  } else if (d_.xPlacement !== undefined) {
    throw new Error('xPlacement is only written when valueFormat.xPlacement')
  }
  if (valueFormat.yPlacement) {
    const yPlacement = d_.yPlacement
    if (yPlacement === undefined) {
      throw new Error('yPlacement is needed when valueFormat.yPlacement')
    }
    w_.i16(yPlacement)
  } else if (d_.yPlacement !== undefined) {
    throw new Error('yPlacement is only written when valueFormat.yPlacement')
  }
  if (valueFormat.xAdvance) {
    const xAdvance = d_.xAdvance
    if (xAdvance === undefined) {
      throw new Error('xAdvance is needed when valueFormat.xAdvance')
    }
    w_.i16(xAdvance)
  } else if (d_.xAdvance !== undefined) {
    throw new Error('xAdvance is only written when valueFormat.xAdvance')
  }
  if (valueFormat.yAdvance) {
    const yAdvance = d_.yAdvance
    if (yAdvance === undefined) {
      throw new Error('yAdvance is needed when valueFormat.yAdvance')
    }
    w_.i16(yAdvance)
  } else if (d_.yAdvance !== undefined) {
    throw new Error('yAdvance is only written when valueFormat.yAdvance')
  }
  if (valueFormat.xPlaDevice) {
    const xPlaDevice = d_.xPlaDevice
    if (xPlaDevice === undefined) {
      throw new Error('xPlaDevice is needed when valueFormat.xPlaDevice')
    }
    if (xPlaDevice === null) w_.u16(0)
    else w_.offset16((w_) => writeDevice(w_, xPlaDevice), xPlaDevice)
  } else if (d_.xPlaDevice !== undefined) {
    throw new Error('xPlaDevice is only written when valueFormat.xPlaDevice')
  }
  if (valueFormat.yPlaDevice) {
    const yPlaDevice = d_.yPlaDevice
    if (yPlaDevice === undefined) {
      throw new Error('yPlaDevice is needed when valueFormat.yPlaDevice')
    }
    if (yPlaDevice === null) w_.u16(0)
    else w_.offset16((w_) => writeDevice(w_, yPlaDevice), yPlaDevice)
  } else if (d_.yPlaDevice !== undefined) {
    throw new Error('yPlaDevice is only written when valueFormat.yPlaDevice')
  }
  if (valueFormat.xAdvDevice) {
    const xAdvDevice = d_.xAdvDevice
    if (xAdvDevice === undefined) {
      throw new Error('xAdvDevice is needed when valueFormat.xAdvDevice')
    }
    if (xAdvDevice === null) w_.u16(0)
    else w_.offset16((w_) => writeDevice(w_, xAdvDevice), xAdvDevice)
  } else if (d_.xAdvDevice !== undefined) {
    throw new Error('xAdvDevice is only written when valueFormat.xAdvDevice')
  }
  if (valueFormat.yAdvDevice) {
    const yAdvDevice = d_.yAdvDevice
    if (yAdvDevice === undefined) {
      throw new Error('yAdvDevice is needed when valueFormat.yAdvDevice')
    }
    if (yAdvDevice === null) w_.u16(0)
    else w_.offset16((w_) => writeDevice(w_, yAdvDevice), yAdvDevice)
  } else if (d_.yAdvDevice !== undefined) {
    throw new Error('yAdvDevice is only written when valueFormat.yAdvDevice')
  }
}

export interface Device {
  startSize: number
  endSize: number
  deltaFormat: number
  deltaValues: Uint8Array
}

export function readDevice(r_: Reader): Device {
  const startSize = r_.u16()
  const endSize = r_.u16()
  const deltaFormat = r_.u16()
  const deltaValues = r_.u8Array(
    deltaFormat > 3 ? 0 : (
      ((((endSize - startSize + 1) << deltaFormat) + 15) >> 4) * 2
    ),
  )

  return {
    startSize,
    endSize,
    deltaFormat,
    deltaValues,
  }
}

export function writeDevice(w_: Writer, d_: Device): void {
  w_.u16(d_.startSize)
  w_.u16(d_.endSize)
  w_.u16(d_.deltaFormat)
  w_.buffer(d_.deltaValues)
}

export interface PairPosFormat1 {
  posFormat: 1
  coverage: Coverage
  valueFormat1: ValueFormat
  valueFormat2: ValueFormat
  pairSets: PairSet[]
}

export interface PairPosFormat2 {
  posFormat: 2
  coverage: Coverage
  valueFormat1: ValueFormat
  valueFormat2: ValueFormat
  classDef1: ClassDef
  classDef2: ClassDef
  class2Count: number
  class1Records: Class1Record[]
}

export type PairPos = PairPosFormat1 | PairPosFormat2

export function readPairPos(r_: Reader): PairPos {
  const posFormat = r_.u16()
  switch (posFormat) {
    case 1: {
      const coverageOffset = r_.u16()
      const valueFormat1 = readValueFormat(r_)
      const valueFormat2 = readValueFormat(r_)
      const pairSetCount = r_.u16()
      const pairSets = r_
        .array(pairSetCount, (r_) => r_.u16())
        .map((o_) => readPairSet(r_.subtable(o_), valueFormat1, valueFormat2))
      const coverage = r_.follow(coverageOffset, readCoverage)
      return {
        posFormat,
        coverage,
        valueFormat1,
        valueFormat2,
        pairSets,
      }
    }
    case 2: {
      const coverageOffset = r_.u16()
      const valueFormat1 = readValueFormat(r_)
      const valueFormat2 = readValueFormat(r_)
      const classDef1Offset = r_.u16()
      const classDef2Offset = r_.u16()
      const class1Count = r_.u16()
      const class2Count = r_.u16()
      const class1Records = r_.array(class1Count, (r_) =>
        readClass1Record(r_, valueFormat1, valueFormat2, class2Count),
      )
      const coverage = r_.follow(coverageOffset, readCoverage)
      const classDef1 = r_.follow(classDef1Offset, readClassDef)
      const classDef2 = r_.follow(classDef2Offset, readClassDef)
      return {
        posFormat,
        coverage,
        valueFormat1,
        valueFormat2,
        classDef1,
        classDef2,
        class2Count,
        class1Records,
      }
    }
    default:
      throw new Error(`Unknown PairPos posFormat: ${posFormat}`)
  }
}

export function writePairPos(w_: Writer, d_: PairPos): void {
  switch (d_.posFormat) {
    case 1: {
      w_.u16(d_.posFormat)
      w_.offset16((w_) => writeCoverage(w_, d_.coverage), d_.coverage)
      w_.u16(d_.valueFormat1.value)
      w_.u16(d_.valueFormat2.value)
      w_.u16(d_.pairSets.length)
      for (const item of d_.pairSets) {
        w_.offset16(
          (w_) => writePairSet(w_, item, d_.valueFormat1, d_.valueFormat2),
          item,
        )
      }
      return
    }
    case 2: {
      w_.u16(d_.posFormat)
      w_.offset16((w_) => writeCoverage(w_, d_.coverage), d_.coverage)
      w_.u16(d_.valueFormat1.value)
      w_.u16(d_.valueFormat2.value)
      w_.offset16((w_) => writeClassDef(w_, d_.classDef1), d_.classDef1)
      w_.offset16((w_) => writeClassDef(w_, d_.classDef2), d_.classDef2)
      w_.u16(d_.class1Records.length)
      w_.u16(d_.class2Count)
      for (const item of d_.class1Records) {
        writeClass1Record(
          w_,
          item,
          d_.valueFormat1,
          d_.valueFormat2,
          d_.class2Count,
        )
      }
      return
    }
    default:
      throw new Error(`Unknown PairPos posFormat`)
  }
}

export interface PairSet {
  pairValueRecords: PairValueRecord[]
}

export function readPairSet(
  r_: Reader,
  valueFormat1: ValueFormat,
  valueFormat2: ValueFormat,
): PairSet {
  const pairValueCount = r_.u16()
  const pairValueRecords = r_.array(pairValueCount, (r_) =>
    readPairValueRecord(r_, valueFormat1, valueFormat2),
  )

  return {
    pairValueRecords,
  }
}

export function writePairSet(
  w_: Writer,
  d_: PairSet,
  valueFormat1: ValueFormat,
  valueFormat2: ValueFormat,
): void {
  w_.u16(d_.pairValueRecords.length)
  for (const item of d_.pairValueRecords) {
    writePairValueRecord(w_, item, valueFormat1, valueFormat2)
  }
}

export interface PairValueRecord {
  secondGlyph: number
  valueRecord1: ValueRecord
  valueRecord2: ValueRecord
}

export function readPairValueRecord(
  r_: Reader,
  valueFormat1: ValueFormat,
  valueFormat2: ValueFormat,
): PairValueRecord {
  const secondGlyph = r_.u16()
  const valueRecord1 = readValueRecord(r_, valueFormat1)
  const valueRecord2 = readValueRecord(r_, valueFormat2)

  return {
    secondGlyph,
    valueRecord1,
    valueRecord2,
  }
}

export function writePairValueRecord(
  w_: Writer,
  d_: PairValueRecord,
  valueFormat1: ValueFormat,
  valueFormat2: ValueFormat,
): void {
  w_.u16(d_.secondGlyph)
  writeValueRecord(w_, d_.valueRecord1, valueFormat1)
  writeValueRecord(w_, d_.valueRecord2, valueFormat2)
}

export interface ClassDefFormat1 {
  classFormat: 1
  startGlyphId: number
  classValues: number[]
}

export interface ClassDefFormat2 {
  classFormat: 2
  classRangeRecords: ClassRangeRecord[]
}

export type ClassDef = ClassDefFormat1 | ClassDefFormat2

export function readClassDef(r_: Reader): ClassDef {
  const classFormat = r_.u16()
  switch (classFormat) {
    case 1: {
      const startGlyphId = r_.u16()
      const glyphCount = r_.u16()
      const classValues = r_.array(glyphCount, (r_) => r_.u16())
      return {
        classFormat,
        startGlyphId,
        classValues,
      }
    }
    case 2: {
      const classRangeCount = r_.u16()
      const classRangeRecords = r_.array(classRangeCount, readClassRangeRecord)
      return {
        classFormat,
        classRangeRecords,
      }
    }
    default:
      throw new Error(`Unknown ClassDef classFormat: ${classFormat}`)
  }
}

export function writeClassDef(w_: Writer, d_: ClassDef): void {
  switch (d_.classFormat) {
    case 1: {
      w_.u16(d_.classFormat)
      w_.u16(d_.startGlyphId)
      w_.u16(d_.classValues.length)
      w_.array('u16', d_.classValues)
      return
    }
    case 2: {
      w_.u16(d_.classFormat)
      w_.u16(d_.classRangeRecords.length)
      for (const item of d_.classRangeRecords) {
        writeClassRangeRecord(w_, item)
      }
      return
    }
    default:
      throw new Error(`Unknown ClassDef classFormat`)
  }
}

export interface ClassRangeRecord {
  startGlyphId: number
  endGlyphId: number
  classValue: number
}

export function readClassRangeRecord(r_: Reader): ClassRangeRecord {
  const startGlyphId = r_.u16()
  const endGlyphId = r_.u16()
  const classValue = r_.u16()

  return {
    startGlyphId,
    endGlyphId,
    classValue,
  }
}

export function writeClassRangeRecord(w_: Writer, d_: ClassRangeRecord): void {
  w_.u16(d_.startGlyphId)
  w_.u16(d_.endGlyphId)
  w_.u16(d_.classValue)
}

export interface Class1Record {
  class2Records: Class2Record[]
}

export function readClass1Record(
  r_: Reader,
  valueFormat1: ValueFormat,
  valueFormat2: ValueFormat,
  class2Count: number,
): Class1Record {
  const class2Records = r_.array(class2Count, (r_) =>
    readClass2Record(r_, valueFormat1, valueFormat2),
  )

  return {
    class2Records,
  }
}

export function writeClass1Record(
  w_: Writer,
  d_: Class1Record,
  valueFormat1: ValueFormat,
  valueFormat2: ValueFormat,
  class2Count: number,
): void {
  if (d_.class2Records.length !== class2Count) {
    throw new Error(
      `class2Records has ${d_.class2Records.length} items, but class2Count is ${class2Count}`,
    )
  }
  for (const item of d_.class2Records) {
    writeClass2Record(w_, item, valueFormat1, valueFormat2)
  }
}

export interface Class2Record {
  valueRecord1: ValueRecord
  valueRecord2: ValueRecord
}

export function readClass2Record(
  r_: Reader,
  valueFormat1: ValueFormat,
  valueFormat2: ValueFormat,
): Class2Record {
  const valueRecord1 = readValueRecord(r_, valueFormat1)
  const valueRecord2 = readValueRecord(r_, valueFormat2)

  return {
    valueRecord1,
    valueRecord2,
  }
}

export function writeClass2Record(
  w_: Writer,
  d_: Class2Record,
  valueFormat1: ValueFormat,
  valueFormat2: ValueFormat,
): void {
  writeValueRecord(w_, d_.valueRecord1, valueFormat1)
  writeValueRecord(w_, d_.valueRecord2, valueFormat2)
}

export interface CursivePosFormat1 {
  posFormat: 1
  coverage: Coverage
  entryExitRecords: EntryExitRecord[]
}

export type CursivePos = CursivePosFormat1

export function readCursivePos(r_: Reader): CursivePos {
  const posFormat = r_.u16()
  switch (posFormat) {
    case 1: {
      const coverageOffset = r_.u16()
      const entryExitCount = r_.u16()
      const entryExitRecords = r_.array(entryExitCount, readEntryExitRecord)
      const coverage = r_.follow(coverageOffset, readCoverage)
      return {
        posFormat,
        coverage,
        entryExitRecords,
      }
    }
    default:
      throw new Error(`Unknown CursivePos posFormat: ${posFormat}`)
  }
}

export function writeCursivePos(w_: Writer, d_: CursivePos): void {
  switch (d_.posFormat) {
    case 1: {
      w_.u16(d_.posFormat)
      w_.offset16((w_) => writeCoverage(w_, d_.coverage), d_.coverage)
      w_.u16(d_.entryExitRecords.length)
      for (const item of d_.entryExitRecords) {
        writeEntryExitRecord(w_, item)
      }
      return
    }
    default:
      throw new Error(`Unknown CursivePos posFormat`)
  }
}

export interface EntryExitRecord {
  entryAnchor: Anchor | null
  exitAnchor: Anchor | null
}

export function readEntryExitRecord(r_: Reader): EntryExitRecord {
  const entryAnchorOffset = r_.u16()
  const exitAnchorOffset = r_.u16()
  const entryAnchor =
    entryAnchorOffset ? r_.follow(entryAnchorOffset, readAnchor) : null
  const exitAnchor =
    exitAnchorOffset ? r_.follow(exitAnchorOffset, readAnchor) : null

  return {
    entryAnchor,
    exitAnchor,
  }
}

export function writeEntryExitRecord(w_: Writer, d_: EntryExitRecord): void {
  if (d_.entryAnchor === null) {
    w_.u16(0)
  } else {
    const entryAnchor = d_.entryAnchor
    w_.offset16((w_) => writeAnchor(w_, entryAnchor), entryAnchor)
  }
  if (d_.exitAnchor === null) {
    w_.u16(0)
  } else {
    const exitAnchor = d_.exitAnchor
    w_.offset16((w_) => writeAnchor(w_, exitAnchor), exitAnchor)
  }
}

export interface AnchorFormat1 {
  anchorFormat: 1
  xCoordinate: number
  yCoordinate: number
}

export interface AnchorFormat2 {
  anchorFormat: 2
  xCoordinate: number
  yCoordinate: number
  anchorPoint: number
}

export interface AnchorFormat3 {
  anchorFormat: 3
  xCoordinate: number
  yCoordinate: number
  xDevice: Device | null
  yDevice: Device | null
}

export type Anchor = AnchorFormat1 | AnchorFormat2 | AnchorFormat3

export function readAnchor(r_: Reader): Anchor {
  const anchorFormat = r_.u16()
  switch (anchorFormat) {
    case 1: {
      const xCoordinate = r_.i16()
      const yCoordinate = r_.i16()
      return {
        anchorFormat,
        xCoordinate,
        yCoordinate,
      }
    }
    case 2: {
      const xCoordinate = r_.i16()
      const yCoordinate = r_.i16()
      const anchorPoint = r_.u16()
      return {
        anchorFormat,
        xCoordinate,
        yCoordinate,
        anchorPoint,
      }
    }
    case 3: {
      const xCoordinate = r_.i16()
      const yCoordinate = r_.i16()
      const xDeviceOffset = r_.u16()
      const yDeviceOffset = r_.u16()
      const xDevice =
        xDeviceOffset ? r_.follow(xDeviceOffset, readDevice) : null
      const yDevice =
        yDeviceOffset ? r_.follow(yDeviceOffset, readDevice) : null
      return {
        anchorFormat,
        xCoordinate,
        yCoordinate,
        xDevice,
        yDevice,
      }
    }
    default:
      throw new Error(`Unknown Anchor anchorFormat: ${anchorFormat}`)
  }
}

export function writeAnchor(w_: Writer, d_: Anchor): void {
  switch (d_.anchorFormat) {
    case 1: {
      w_.u16(d_.anchorFormat)
      w_.i16(d_.xCoordinate)
      w_.i16(d_.yCoordinate)
      return
    }
    case 2: {
      w_.u16(d_.anchorFormat)
      w_.i16(d_.xCoordinate)
      w_.i16(d_.yCoordinate)
      w_.u16(d_.anchorPoint)
      return
    }
    case 3: {
      w_.u16(d_.anchorFormat)
      w_.i16(d_.xCoordinate)
      w_.i16(d_.yCoordinate)
      if (d_.xDevice === null) {
        w_.u16(0)
      } else {
        const xDevice = d_.xDevice
        w_.offset16((w_) => writeDevice(w_, xDevice), xDevice)
      }
      if (d_.yDevice === null) {
        w_.u16(0)
      } else {
        const yDevice = d_.yDevice
        w_.offset16((w_) => writeDevice(w_, yDevice), yDevice)
      }
      return
    }
    default:
      throw new Error(`Unknown Anchor anchorFormat`)
  }
}

export interface MarkBasePosFormat1 {
  posFormat: 1
  markCoverage: Coverage
  baseCoverage: Coverage
  markClassCount: number
  markArray: MarkArray
  baseArray: AnchorArray
}

export type MarkBasePos = MarkBasePosFormat1

export function readMarkBasePos(r_: Reader): MarkBasePos {
  const posFormat = r_.u16()
  switch (posFormat) {
    case 1: {
      const markCoverageOffset = r_.u16()
      const baseCoverageOffset = r_.u16()
      const markClassCount = r_.u16()
      const markArrayOffset = r_.u16()
      const baseArrayOffset = r_.u16()
      const markCoverage = r_.follow(markCoverageOffset, readCoverage)
      const baseCoverage = r_.follow(baseCoverageOffset, readCoverage)
      const markArray = r_.follow(markArrayOffset, readMarkArray)
      const baseArray = readAnchorArray(
        r_.subtable(baseArrayOffset),
        markClassCount,
      )
      return {
        posFormat,
        markCoverage,
        baseCoverage,
        markClassCount,
        markArray,
        baseArray,
      }
    }
    default:
      throw new Error(`Unknown MarkBasePos posFormat: ${posFormat}`)
  }
}

export function writeMarkBasePos(w_: Writer, d_: MarkBasePos): void {
  switch (d_.posFormat) {
    case 1: {
      w_.u16(d_.posFormat)
      w_.offset16((w_) => writeCoverage(w_, d_.markCoverage), d_.markCoverage)
      w_.offset16((w_) => writeCoverage(w_, d_.baseCoverage), d_.baseCoverage)
      w_.u16(d_.markClassCount)
      w_.offset16((w_) => writeMarkArray(w_, d_.markArray), d_.markArray)
      w_.offset16(
        (w_) => writeAnchorArray(w_, d_.baseArray, d_.markClassCount),
        d_.baseArray,
      )
      return
    }
    default:
      throw new Error(`Unknown MarkBasePos posFormat`)
  }
}

export interface MarkArray {
  markRecords: MarkRecord[]
}

export function readMarkArray(r_: Reader): MarkArray {
  const markCount = r_.u16()
  const markRecords = r_.array(markCount, readMarkRecord)

  return {
    markRecords,
  }
}

export function writeMarkArray(w_: Writer, d_: MarkArray): void {
  w_.u16(d_.markRecords.length)
  for (const item of d_.markRecords) {
    writeMarkRecord(w_, item)
  }
}

export interface MarkRecord {
  markClass: number
  markAnchor: Anchor
}

export function readMarkRecord(r_: Reader): MarkRecord {
  const markClass = r_.u16()
  const markAnchorOffset = r_.u16()
  const markAnchor = r_.follow(markAnchorOffset, readAnchor)

  return {
    markClass,
    markAnchor,
  }
}

export function writeMarkRecord(w_: Writer, d_: MarkRecord): void {
  w_.u16(d_.markClass)
  w_.offset16((w_) => writeAnchor(w_, d_.markAnchor), d_.markAnchor)
}

export interface AnchorArray {
  records: AnchorRecord[]
}

export function readAnchorArray(
  r_: Reader,
  markClassCount: number,
): AnchorArray {
  const count = r_.u16()
  const records = r_.array(count, (r_) => readAnchorRecord(r_, markClassCount))

  return {
    records,
  }
}

export function writeAnchorArray(
  w_: Writer,
  d_: AnchorArray,
  markClassCount: number,
): void {
  w_.u16(d_.records.length)
  for (const item of d_.records) {
    writeAnchorRecord(w_, item, markClassCount)
  }
}

export interface AnchorRecord {
  anchors: (Anchor | null)[]
}

export function readAnchorRecord(
  r_: Reader,
  markClassCount: number,
): AnchorRecord {
  const anchors = r_
    .array(markClassCount, (r_) => r_.u16())
    .map((o_) => (o_ ? r_.follow(o_, readAnchor) : null))

  return {
    anchors,
  }
}

export function writeAnchorRecord(
  w_: Writer,
  d_: AnchorRecord,
  markClassCount: number,
): void {
  if (d_.anchors.length !== markClassCount) {
    throw new Error(
      `anchors has ${d_.anchors.length} items, but markClassCount is ${markClassCount}`,
    )
  }
  for (const item of d_.anchors) {
    if (item === null) w_.u16(0)
    else w_.offset16((w_) => writeAnchor(w_, item), item)
  }
}

export interface MarkLigPosFormat1 {
  posFormat: 1
  markCoverage: Coverage
  ligatureCoverage: Coverage
  markClassCount: number
  markArray: MarkArray
  ligatureArray: LigatureArray
}

export type MarkLigPos = MarkLigPosFormat1

export function readMarkLigPos(r_: Reader): MarkLigPos {
  const posFormat = r_.u16()
  switch (posFormat) {
    case 1: {
      const markCoverageOffset = r_.u16()
      const ligatureCoverageOffset = r_.u16()
      const markClassCount = r_.u16()
      const markArrayOffset = r_.u16()
      const ligatureArrayOffset = r_.u16()
      const markCoverage = r_.follow(markCoverageOffset, readCoverage)
      const ligatureCoverage = r_.follow(ligatureCoverageOffset, readCoverage)
      const markArray = r_.follow(markArrayOffset, readMarkArray)
      const ligatureArray = readLigatureArray(
        r_.subtable(ligatureArrayOffset),
        markClassCount,
      )
      return {
        posFormat,
        markCoverage,
        ligatureCoverage,
        markClassCount,
        markArray,
        ligatureArray,
      }
    }
    default:
      throw new Error(`Unknown MarkLigPos posFormat: ${posFormat}`)
  }
}

export function writeMarkLigPos(w_: Writer, d_: MarkLigPos): void {
  switch (d_.posFormat) {
    case 1: {
      w_.u16(d_.posFormat)
      w_.offset16((w_) => writeCoverage(w_, d_.markCoverage), d_.markCoverage)
      w_.offset16(
        (w_) => writeCoverage(w_, d_.ligatureCoverage),
        d_.ligatureCoverage,
      )
      w_.u16(d_.markClassCount)
      w_.offset16((w_) => writeMarkArray(w_, d_.markArray), d_.markArray)
      w_.offset16(
        (w_) => writeLigatureArray(w_, d_.ligatureArray, d_.markClassCount),
        d_.ligatureArray,
      )
      return
    }
    default:
      throw new Error(`Unknown MarkLigPos posFormat`)
  }
}

export interface LigatureArray {
  ligatureAttaches: LigatureAttach[]
}

export function readLigatureArray(
  r_: Reader,
  markClassCount: number,
): LigatureArray {
  const ligatureCount = r_.u16()
  const ligatureAttaches = r_
    .array(ligatureCount, (r_) => r_.u16())
    .map((o_) => readLigatureAttach(r_.subtable(o_), markClassCount))

  return {
    ligatureAttaches,
  }
}

export function writeLigatureArray(
  w_: Writer,
  d_: LigatureArray,
  markClassCount: number,
): void {
  w_.u16(d_.ligatureAttaches.length)
  for (const item of d_.ligatureAttaches) {
    w_.offset16((w_) => writeLigatureAttach(w_, item, markClassCount), item)
  }
}

export interface LigatureAttach {
  componentRecords: AnchorRecord[]
}

export function readLigatureAttach(
  r_: Reader,
  markClassCount: number,
): LigatureAttach {
  const componentCount = r_.u16()
  const componentRecords = r_.array(componentCount, (r_) =>
    readAnchorRecord(r_, markClassCount),
  )

  return {
    componentRecords,
  }
}

export function writeLigatureAttach(
  w_: Writer,
  d_: LigatureAttach,
  markClassCount: number,
): void {
  w_.u16(d_.componentRecords.length)
  for (const item of d_.componentRecords) {
    writeAnchorRecord(w_, item, markClassCount)
  }
}

export interface MarkMarkPosFormat1 {
  posFormat: 1
  mark1Coverage: Coverage
  mark2Coverage: Coverage
  markClassCount: number
  mark1Array: MarkArray
  mark2Array: AnchorArray
}

export type MarkMarkPos = MarkMarkPosFormat1

export function readMarkMarkPos(r_: Reader): MarkMarkPos {
  const posFormat = r_.u16()
  switch (posFormat) {
    case 1: {
      const mark1CoverageOffset = r_.u16()
      const mark2CoverageOffset = r_.u16()
      const markClassCount = r_.u16()
      const mark1ArrayOffset = r_.u16()
      const mark2ArrayOffset = r_.u16()
      const mark1Coverage = r_.follow(mark1CoverageOffset, readCoverage)
      const mark2Coverage = r_.follow(mark2CoverageOffset, readCoverage)
      const mark1Array = r_.follow(mark1ArrayOffset, readMarkArray)
      const mark2Array = readAnchorArray(
        r_.subtable(mark2ArrayOffset),
        markClassCount,
      )
      return {
        posFormat,
        mark1Coverage,
        mark2Coverage,
        markClassCount,
        mark1Array,
        mark2Array,
      }
    }
    default:
      throw new Error(`Unknown MarkMarkPos posFormat: ${posFormat}`)
  }
}

export function writeMarkMarkPos(w_: Writer, d_: MarkMarkPos): void {
  switch (d_.posFormat) {
    case 1: {
      w_.u16(d_.posFormat)
      w_.offset16((w_) => writeCoverage(w_, d_.mark1Coverage), d_.mark1Coverage)
      w_.offset16((w_) => writeCoverage(w_, d_.mark2Coverage), d_.mark2Coverage)
      w_.u16(d_.markClassCount)
      w_.offset16((w_) => writeMarkArray(w_, d_.mark1Array), d_.mark1Array)
      w_.offset16(
        (w_) => writeAnchorArray(w_, d_.mark2Array, d_.markClassCount),
        d_.mark2Array,
      )
      return
    }
    default:
      throw new Error(`Unknown MarkMarkPos posFormat`)
  }
}

export interface SequenceContextFormat1 {
  format: 1
  coverage: Coverage
  seqRuleSets: (SequenceRuleSet | null)[]
}

export interface SequenceContextFormat2 {
  format: 2
  coverage: Coverage
  classDef: ClassDef
  classSeqRuleSets: (SequenceRuleSet | null)[]
}

export interface SequenceContextFormat3 {
  format: 3
  coverages: Coverage[]
  seqLookupRecords: SequenceLookupRecord[]
}

export type SequenceContext =
  SequenceContextFormat1 | SequenceContextFormat2 | SequenceContextFormat3

export function readSequenceContext(r_: Reader): SequenceContext {
  const format = r_.u16()
  switch (format) {
    case 1: {
      const coverageOffset = r_.u16()
      const seqRuleSetCount = r_.u16()
      const seqRuleSets = r_
        .array(seqRuleSetCount, (r_) => r_.u16())
        .map((o_) => (o_ ? r_.follow(o_, readSequenceRuleSet) : null))
      const coverage = r_.follow(coverageOffset, readCoverage)
      return {
        format,
        coverage,
        seqRuleSets,
      }
    }
    case 2: {
      const coverageOffset = r_.u16()
      const classDefOffset = r_.u16()
      const classSeqRuleSetCount = r_.u16()
      const classSeqRuleSets = r_
        .array(classSeqRuleSetCount, (r_) => r_.u16())
        .map((o_) => (o_ ? r_.follow(o_, readSequenceRuleSet) : null))
      const coverage = r_.follow(coverageOffset, readCoverage)
      const classDef = r_.follow(classDefOffset, readClassDef)
      return {
        format,
        coverage,
        classDef,
        classSeqRuleSets,
      }
    }
    case 3: {
      const glyphCount = r_.u16()
      const seqLookupCount = r_.u16()
      const coverages = r_
        .array(glyphCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readCoverage))
      const seqLookupRecords = r_.array(
        seqLookupCount,
        readSequenceLookupRecord,
      )
      return {
        format,
        coverages,
        seqLookupRecords,
      }
    }
    default:
      throw new Error(`Unknown SequenceContext format: ${format}`)
  }
}

export function writeSequenceContext(w_: Writer, d_: SequenceContext): void {
  switch (d_.format) {
    case 1: {
      w_.u16(d_.format)
      w_.offset16((w_) => writeCoverage(w_, d_.coverage), d_.coverage)
      w_.u16(d_.seqRuleSets.length)
      for (const item of d_.seqRuleSets) {
        if (item === null) w_.u16(0)
        else w_.offset16((w_) => writeSequenceRuleSet(w_, item), item)
      }
      return
    }
    case 2: {
      w_.u16(d_.format)
      w_.offset16((w_) => writeCoverage(w_, d_.coverage), d_.coverage)
      w_.offset16((w_) => writeClassDef(w_, d_.classDef), d_.classDef)
      w_.u16(d_.classSeqRuleSets.length)
      for (const item of d_.classSeqRuleSets) {
        if (item === null) w_.u16(0)
        else w_.offset16((w_) => writeSequenceRuleSet(w_, item), item)
      }
      return
    }
    case 3: {
      w_.u16(d_.format)
      w_.u16(d_.coverages.length)
      w_.u16(d_.seqLookupRecords.length)
      for (const item of d_.coverages) {
        w_.offset16((w_) => writeCoverage(w_, item), item)
      }
      for (const item of d_.seqLookupRecords) {
        writeSequenceLookupRecord(w_, item)
      }
      return
    }
    default:
      throw new Error(`Unknown SequenceContext format`)
  }
}

export interface SequenceRuleSet {
  seqRules: SequenceRule[]
}

export function readSequenceRuleSet(r_: Reader): SequenceRuleSet {
  const seqRuleCount = r_.u16()
  const seqRules = r_
    .array(seqRuleCount, (r_) => r_.u16())
    .map((o_) => r_.follow(o_, readSequenceRule))

  return {
    seqRules,
  }
}

export function writeSequenceRuleSet(w_: Writer, d_: SequenceRuleSet): void {
  w_.u16(d_.seqRules.length)
  for (const item of d_.seqRules) {
    w_.offset16((w_) => writeSequenceRule(w_, item), item)
  }
}

export interface SequenceRule {
  inputSequence: number[]
  seqLookupRecords: SequenceLookupRecord[]
}

export function readSequenceRule(r_: Reader): SequenceRule {
  const glyphCount = r_.u16()
  const seqLookupCount = r_.u16()
  const inputSequence = r_.array(glyphCount - 1, (r_) => r_.u16())
  const seqLookupRecords = r_.array(seqLookupCount, readSequenceLookupRecord)

  return {
    inputSequence,
    seqLookupRecords,
  }
}

export function writeSequenceRule(w_: Writer, d_: SequenceRule): void {
  w_.u16(d_.inputSequence.length + 1)
  w_.u16(d_.seqLookupRecords.length)
  w_.array('u16', d_.inputSequence)
  for (const item of d_.seqLookupRecords) {
    writeSequenceLookupRecord(w_, item)
  }
}

export interface SequenceLookupRecord {
  sequenceIndex: number
  lookupListIndex: number
}

export function readSequenceLookupRecord(r_: Reader): SequenceLookupRecord {
  const sequenceIndex = r_.u16()
  const lookupListIndex = r_.u16()

  return {
    sequenceIndex,
    lookupListIndex,
  }
}

export function writeSequenceLookupRecord(
  w_: Writer,
  d_: SequenceLookupRecord,
): void {
  w_.u16(d_.sequenceIndex)
  w_.u16(d_.lookupListIndex)
}

export interface ChainedSequenceContextFormat1 {
  format: 1
  coverage: Coverage
  chainedSeqRuleSets: (ChainedSequenceRuleSet | null)[]
}

export interface ChainedSequenceContextFormat2 {
  format: 2
  coverage: Coverage
  backtrackClassDef: ClassDef | null
  inputClassDef: ClassDef
  lookaheadClassDef: ClassDef | null
  chainedClassSeqRuleSets: (ChainedSequenceRuleSet | null)[]
}

export interface ChainedSequenceContextFormat3 {
  format: 3
  backtrackCoverages: Coverage[]
  inputCoverages: Coverage[]
  lookaheadCoverages: Coverage[]
  seqLookupRecords: SequenceLookupRecord[]
}

export type ChainedSequenceContext =
  | ChainedSequenceContextFormat1
  | ChainedSequenceContextFormat2
  | ChainedSequenceContextFormat3

export function readChainedSequenceContext(r_: Reader): ChainedSequenceContext {
  const format = r_.u16()
  switch (format) {
    case 1: {
      const coverageOffset = r_.u16()
      const chainedSeqRuleSetCount = r_.u16()
      const chainedSeqRuleSets = r_
        .array(chainedSeqRuleSetCount, (r_) => r_.u16())
        .map((o_) => (o_ ? r_.follow(o_, readChainedSequenceRuleSet) : null))
      const coverage = r_.follow(coverageOffset, readCoverage)
      return {
        format,
        coverage,
        chainedSeqRuleSets,
      }
    }
    case 2: {
      const coverageOffset = r_.u16()
      const backtrackClassDefOffset = r_.u16()
      const inputClassDefOffset = r_.u16()
      const lookaheadClassDefOffset = r_.u16()
      const chainedClassSeqRuleSetCount = r_.u16()
      const chainedClassSeqRuleSets = r_
        .array(chainedClassSeqRuleSetCount, (r_) => r_.u16())
        .map((o_) => (o_ ? r_.follow(o_, readChainedSequenceRuleSet) : null))
      const coverage = r_.follow(coverageOffset, readCoverage)
      const backtrackClassDef =
        backtrackClassDefOffset ?
          r_.follow(backtrackClassDefOffset, readClassDef)
        : null
      const inputClassDef = r_.follow(inputClassDefOffset, readClassDef)
      const lookaheadClassDef =
        lookaheadClassDefOffset ?
          r_.follow(lookaheadClassDefOffset, readClassDef)
        : null
      return {
        format,
        coverage,
        backtrackClassDef,
        inputClassDef,
        lookaheadClassDef,
        chainedClassSeqRuleSets,
      }
    }
    case 3: {
      const backtrackGlyphCount = r_.u16()
      const backtrackCoverages = r_
        .array(backtrackGlyphCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readCoverage))
      const inputGlyphCount = r_.u16()
      const inputCoverages = r_
        .array(inputGlyphCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readCoverage))
      const lookaheadGlyphCount = r_.u16()
      const lookaheadCoverages = r_
        .array(lookaheadGlyphCount, (r_) => r_.u16())
        .map((o_) => r_.follow(o_, readCoverage))
      const seqLookupCount = r_.u16()
      const seqLookupRecords = r_.array(
        seqLookupCount,
        readSequenceLookupRecord,
      )
      return {
        format,
        backtrackCoverages,
        inputCoverages,
        lookaheadCoverages,
        seqLookupRecords,
      }
    }
    default:
      throw new Error(`Unknown ChainedSequenceContext format: ${format}`)
  }
}

export function writeChainedSequenceContext(
  w_: Writer,
  d_: ChainedSequenceContext,
): void {
  switch (d_.format) {
    case 1: {
      w_.u16(d_.format)
      w_.offset16((w_) => writeCoverage(w_, d_.coverage), d_.coverage)
      w_.u16(d_.chainedSeqRuleSets.length)
      for (const item of d_.chainedSeqRuleSets) {
        if (item === null) w_.u16(0)
        else w_.offset16((w_) => writeChainedSequenceRuleSet(w_, item), item)
      }
      return
    }
    case 2: {
      w_.u16(d_.format)
      w_.offset16((w_) => writeCoverage(w_, d_.coverage), d_.coverage)
      if (d_.backtrackClassDef === null) {
        w_.u16(0)
      } else {
        const backtrackClassDef = d_.backtrackClassDef
        w_.offset16(
          (w_) => writeClassDef(w_, backtrackClassDef),
          backtrackClassDef,
        )
      }
      w_.offset16((w_) => writeClassDef(w_, d_.inputClassDef), d_.inputClassDef)
      if (d_.lookaheadClassDef === null) {
        w_.u16(0)
      } else {
        const lookaheadClassDef = d_.lookaheadClassDef
        w_.offset16(
          (w_) => writeClassDef(w_, lookaheadClassDef),
          lookaheadClassDef,
        )
      }
      w_.u16(d_.chainedClassSeqRuleSets.length)
      for (const item of d_.chainedClassSeqRuleSets) {
        if (item === null) w_.u16(0)
        else w_.offset16((w_) => writeChainedSequenceRuleSet(w_, item), item)
      }
      return
    }
    case 3: {
      w_.u16(d_.format)
      w_.u16(d_.backtrackCoverages.length)
      for (const item of d_.backtrackCoverages) {
        w_.offset16((w_) => writeCoverage(w_, item), item)
      }
      w_.u16(d_.inputCoverages.length)
      for (const item of d_.inputCoverages) {
        w_.offset16((w_) => writeCoverage(w_, item), item)
      }
      w_.u16(d_.lookaheadCoverages.length)
      for (const item of d_.lookaheadCoverages) {
        w_.offset16((w_) => writeCoverage(w_, item), item)
      }
      w_.u16(d_.seqLookupRecords.length)
      for (const item of d_.seqLookupRecords) {
        writeSequenceLookupRecord(w_, item)
      }
      return
    }
    default:
      throw new Error(`Unknown ChainedSequenceContext format`)
  }
}

export interface ChainedSequenceRuleSet {
  chainedSeqRules: ChainedSequenceRule[]
}

export function readChainedSequenceRuleSet(r_: Reader): ChainedSequenceRuleSet {
  const chainedSeqRuleCount = r_.u16()
  const chainedSeqRules = r_
    .array(chainedSeqRuleCount, (r_) => r_.u16())
    .map((o_) => r_.follow(o_, readChainedSequenceRule))

  return {
    chainedSeqRules,
  }
}

export function writeChainedSequenceRuleSet(
  w_: Writer,
  d_: ChainedSequenceRuleSet,
): void {
  w_.u16(d_.chainedSeqRules.length)
  for (const item of d_.chainedSeqRules) {
    w_.offset16((w_) => writeChainedSequenceRule(w_, item), item)
  }
}

export interface ChainedSequenceRule {
  backtrackSequence: number[]
  inputSequence: number[]
  lookaheadSequence: number[]
  seqLookupRecords: SequenceLookupRecord[]
}

export function readChainedSequenceRule(r_: Reader): ChainedSequenceRule {
  const backtrackGlyphCount = r_.u16()
  const backtrackSequence = r_.array(backtrackGlyphCount, (r_) => r_.u16())
  const inputGlyphCount = r_.u16()
  const inputSequence = r_.array(inputGlyphCount - 1, (r_) => r_.u16())
  const lookaheadGlyphCount = r_.u16()
  const lookaheadSequence = r_.array(lookaheadGlyphCount, (r_) => r_.u16())
  const seqLookupCount = r_.u16()
  const seqLookupRecords = r_.array(seqLookupCount, readSequenceLookupRecord)

  return {
    backtrackSequence,
    inputSequence,
    lookaheadSequence,
    seqLookupRecords,
  }
}

export function writeChainedSequenceRule(
  w_: Writer,
  d_: ChainedSequenceRule,
): void {
  w_.u16(d_.backtrackSequence.length)
  w_.array('u16', d_.backtrackSequence)
  w_.u16(d_.inputSequence.length + 1)
  w_.array('u16', d_.inputSequence)
  w_.u16(d_.lookaheadSequence.length)
  w_.array('u16', d_.lookaheadSequence)
  w_.u16(d_.seqLookupRecords.length)
  for (const item of d_.seqLookupRecords) {
    writeSequenceLookupRecord(w_, item)
  }
}

export interface ExtensionPosFormat1 {
  posFormat: 1
  extension: Extension
}

export type ExtensionPos = ExtensionPosFormat1

export function readExtensionPos(r_: Reader): ExtensionPos {
  const posFormat = r_.u16()
  switch (posFormat) {
    case 1: {
      const extension = readExtension(r_)
      return {
        posFormat,
        extension,
      }
    }
    default:
      throw new Error(`Unknown ExtensionPos posFormat: ${posFormat}`)
  }
}

export function writeExtensionPos(w_: Writer, d_: ExtensionPos): void {
  switch (d_.posFormat) {
    case 1: {
      w_.u16(d_.posFormat)
      writeExtension(w_, d_.extension)
      return
    }
    default:
      throw new Error(`Unknown ExtensionPos posFormat`)
  }
}

export interface SingleExtension {
  extensionLookupType: 1
  subtable: SinglePos
}

export interface PairExtension {
  extensionLookupType: 2
  subtable: PairPos
}

export interface CursiveExtension {
  extensionLookupType: 3
  subtable: CursivePos
}

export interface MarkBaseExtension {
  extensionLookupType: 4
  subtable: MarkBasePos
}

export interface MarkLigExtension {
  extensionLookupType: 5
  subtable: MarkLigPos
}

export interface MarkMarkExtension {
  extensionLookupType: 6
  subtable: MarkMarkPos
}

export interface ContextExtension {
  extensionLookupType: 7
  subtable: SequenceContext
}

export interface ChainedContextExtension {
  extensionLookupType: 8
  subtable: ChainedSequenceContext
}

export type Extension =
  | SingleExtension
  | PairExtension
  | CursiveExtension
  | MarkBaseExtension
  | MarkLigExtension
  | MarkMarkExtension
  | ContextExtension
  | ChainedContextExtension

export function readExtension(r_: Reader): Extension {
  const extensionLookupType = r_.u16()
  switch (extensionLookupType) {
    case 1: {
      const subtableOffset = r_.u32()
      const subtable = r_.follow(subtableOffset, readSinglePos)
      return {
        extensionLookupType,
        subtable,
      }
    }
    case 2: {
      const subtableOffset = r_.u32()
      const subtable = r_.follow(subtableOffset, readPairPos)
      return {
        extensionLookupType,
        subtable,
      }
    }
    case 3: {
      const subtableOffset = r_.u32()
      const subtable = r_.follow(subtableOffset, readCursivePos)
      return {
        extensionLookupType,
        subtable,
      }
    }
    case 4: {
      const subtableOffset = r_.u32()
      const subtable = r_.follow(subtableOffset, readMarkBasePos)
      return {
        extensionLookupType,
        subtable,
      }
    }
    case 5: {
      const subtableOffset = r_.u32()
      const subtable = r_.follow(subtableOffset, readMarkLigPos)
      return {
        extensionLookupType,
        subtable,
      }
    }
    case 6: {
      const subtableOffset = r_.u32()
      const subtable = r_.follow(subtableOffset, readMarkMarkPos)
      return {
        extensionLookupType,
        subtable,
      }
    }
    case 7: {
      const subtableOffset = r_.u32()
      const subtable = r_.follow(subtableOffset, readSequenceContext)
      return {
        extensionLookupType,
        subtable,
      }
    }
    case 8: {
      const subtableOffset = r_.u32()
      const subtable = r_.follow(subtableOffset, readChainedSequenceContext)
      return {
        extensionLookupType,
        subtable,
      }
    }
    default:
      throw new Error(
        `Unknown Extension extensionLookupType: ${extensionLookupType}`,
      )
  }
}

export function writeExtension(w_: Writer, d_: Extension): void {
  switch (d_.extensionLookupType) {
    case 1: {
      w_.u16(d_.extensionLookupType)
      w_.offset32(
        (w_) => w_.table(() => writeSinglePos(w_, d_.subtable)),
        d_.subtable,
      )
      return
    }
    case 2: {
      w_.u16(d_.extensionLookupType)
      w_.offset32(
        (w_) => w_.table(() => writePairPos(w_, d_.subtable)),
        d_.subtable,
      )
      return
    }
    case 3: {
      w_.u16(d_.extensionLookupType)
      w_.offset32(
        (w_) => w_.table(() => writeCursivePos(w_, d_.subtable)),
        d_.subtable,
      )
      return
    }
    case 4: {
      w_.u16(d_.extensionLookupType)
      w_.offset32(
        (w_) => w_.table(() => writeMarkBasePos(w_, d_.subtable)),
        d_.subtable,
      )
      return
    }
    case 5: {
      w_.u16(d_.extensionLookupType)
      w_.offset32(
        (w_) => w_.table(() => writeMarkLigPos(w_, d_.subtable)),
        d_.subtable,
      )
      return
    }
    case 6: {
      w_.u16(d_.extensionLookupType)
      w_.offset32(
        (w_) => w_.table(() => writeMarkMarkPos(w_, d_.subtable)),
        d_.subtable,
      )
      return
    }
    case 7: {
      w_.u16(d_.extensionLookupType)
      w_.offset32(
        (w_) => w_.table(() => writeSequenceContext(w_, d_.subtable)),
        d_.subtable,
      )
      return
    }
    case 8: {
      w_.u16(d_.extensionLookupType)
      w_.offset32(
        (w_) => w_.table(() => writeChainedSequenceContext(w_, d_.subtable)),
        d_.subtable,
      )
      return
    }
    default:
      throw new Error(`Unknown Extension extensionLookupType`)
  }
}

export interface FeatureVariations {
  featureVariationRecords: FeatureVariationRecord[]
}

export function readFeatureVariations(r_: Reader): FeatureVariations {
  if (r_.u32() !== 0x10000) throw new Error('_version: expected 0x10000')
  const featureVariationRecordCount = r_.u32()
  const featureVariationRecords = r_.array(
    featureVariationRecordCount,
    readFeatureVariationRecord,
  )

  return {
    featureVariationRecords,
  }
}

export function writeFeatureVariations(
  w_: Writer,
  d_: FeatureVariations,
): void {
  w_.u32(0x10000)
  w_.u32(d_.featureVariationRecords.length)
  for (const item of d_.featureVariationRecords) {
    writeFeatureVariationRecord(w_, item)
  }
}

export interface FeatureVariationRecord {
  conditionSet: ConditionSet | null
  featureTableSubstitution: FeatureTableSubstitution | null
}

export function readFeatureVariationRecord(r_: Reader): FeatureVariationRecord {
  const conditionSetOffset = r_.u32()
  const featureTableSubstitutionOffset = r_.u32()
  const conditionSet =
    conditionSetOffset ? r_.follow(conditionSetOffset, readConditionSet) : null
  const featureTableSubstitution =
    featureTableSubstitutionOffset ?
      r_.follow(featureTableSubstitutionOffset, readFeatureTableSubstitution)
    : null

  return {
    conditionSet,
    featureTableSubstitution,
  }
}

export function writeFeatureVariationRecord(
  w_: Writer,
  d_: FeatureVariationRecord,
): void {
  if (d_.conditionSet === null) {
    w_.u32(0)
  } else {
    const conditionSet = d_.conditionSet
    w_.offset32((w_) => writeConditionSet(w_, conditionSet), conditionSet)
  }
  if (d_.featureTableSubstitution === null) {
    w_.u32(0)
  } else {
    const featureTableSubstitution = d_.featureTableSubstitution
    w_.offset32(
      (w_) => writeFeatureTableSubstitution(w_, featureTableSubstitution),
      featureTableSubstitution,
    )
  }
}

export interface ConditionSet {
  conditions: Condition[]
}

export function readConditionSet(r_: Reader): ConditionSet {
  const conditionCount = r_.u16()
  const conditions = r_
    .array(conditionCount, (r_) => r_.u32())
    .map((o_) => r_.follow(o_, readCondition))

  return {
    conditions,
  }
}

export function writeConditionSet(w_: Writer, d_: ConditionSet): void {
  w_.u16(d_.conditions.length)
  for (const item of d_.conditions) {
    w_.offset32((w_) => writeCondition(w_, item), item)
  }
}

export interface ConditionFormat1 {
  format: 1
  axisIndex: number
  filterRangeMinValue: number
  filterRangeMaxValue: number
}

export type Condition = ConditionFormat1

export function readCondition(r_: Reader): Condition {
  const format = r_.u16()
  switch (format) {
    case 1: {
      const axisIndex = r_.u16()
      const filterRangeMinValue = r_.f2dot14()
      const filterRangeMaxValue = r_.f2dot14()
      return {
        format,
        axisIndex,
        filterRangeMinValue,
        filterRangeMaxValue,
      }
    }
    default:
      throw new Error(`Unknown Condition format: ${format}`)
  }
}

export function writeCondition(w_: Writer, d_: Condition): void {
  switch (d_.format) {
    case 1: {
      w_.u16(d_.format)
      w_.u16(d_.axisIndex)
      w_.f2dot14(d_.filterRangeMinValue)
      w_.f2dot14(d_.filterRangeMaxValue)
      return
    }
    default:
      throw new Error(`Unknown Condition format`)
  }
}

export interface FeatureTableSubstitution {
  substitutions: FeatureTableSubstitutionRecord[]
}

export function readFeatureTableSubstitution(
  r_: Reader,
): FeatureTableSubstitution {
  if (r_.u32() !== 0x10000) throw new Error('_version: expected 0x10000')
  const substitutionCount = r_.u16()
  const substitutions = r_.array(
    substitutionCount,
    readFeatureTableSubstitutionRecord,
  )

  return {
    substitutions,
  }
}

export function writeFeatureTableSubstitution(
  w_: Writer,
  d_: FeatureTableSubstitution,
): void {
  w_.u32(0x10000)
  w_.u16(d_.substitutions.length)
  for (const item of d_.substitutions) {
    writeFeatureTableSubstitutionRecord(w_, item)
  }
}

export interface FeatureTableSubstitutionRecord {
  featureIndex: number
  alternateFeature: Feature
}

export function readFeatureTableSubstitutionRecord(
  r_: Reader,
): FeatureTableSubstitutionRecord {
  const featureIndex = r_.u16()
  const alternateFeatureOffset = r_.u32()
  const alternateFeature = readFeature(r_.subtable(alternateFeatureOffset), '')

  return {
    featureIndex,
    alternateFeature,
  }
}

export function writeFeatureTableSubstitutionRecord(
  w_: Writer,
  d_: FeatureTableSubstitutionRecord,
): void {
  w_.u16(d_.featureIndex)
  w_.offset32(
    (w_) => writeFeature(w_, d_.alternateFeature, ''),
    d_.alternateFeature,
  )
}
