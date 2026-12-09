// The parameters of a feature, whose layout depends on the feature's tag.
// The schema can't dispatch on a value from another table, so the generated
// GPOS reader and writer call these functions for them.
// https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt#tag-size
// https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt#ss01---ss20
// https://learn.microsoft.com/en-us/typography/opentype/spec/features_ae#cv01-cv99

import type { Reader, Writer } from '@otfjs/buffer'

export type FeatureParams =
  FeatureParamsSize | FeatureParamsStylisticSet | FeatureParamsCharacterVariant

/** The `size` feature's parameters: the size a design is meant for. */
export interface FeatureParamsSize {
  /** In decipoints. */
  designSize: number
  /** Identifies fonts of one family that differ only in design size. */
  subfamilyId: number
  subfamilyNameId: number
  /** The range of sizes the design is meant for, in decipoints. */
  rangeStart: number
  rangeEnd: number
}

/** A stylistic set's (`ss01` to `ss20`) parameters: its UI name. */
export interface FeatureParamsStylisticSet {
  version: number
  uiNameId: number
}

/** A character variant's (`cv01` to `cv99`) parameters. */
export interface FeatureParamsCharacterVariant {
  format: number
  featUiLabelNameId: number
  featUiTooltipTextNameId: number
  sampleTextNameId: number
  numNamedParameters: number
  firstParamUiLabelNameId: number
  /** The Unicode values of the characters the feature applies to. */
  characters: number[]
}

export function readFeatureParams(
  view: Reader,
  featureTag: string,
): FeatureParams {
  if (featureTag === 'size') {
    return {
      designSize: view.u16(),
      subfamilyId: view.u16(),
      subfamilyNameId: view.u16(),
      rangeStart: view.u16(),
      rangeEnd: view.u16(),
    }
  }

  if (/^ss\d\d$/.test(featureTag)) {
    return { version: view.u16(), uiNameId: view.u16() }
  }

  if (/^cv\d\d$/.test(featureTag)) {
    const params = {
      format: view.u16(),
      featUiLabelNameId: view.u16(),
      featUiTooltipTextNameId: view.u16(),
      sampleTextNameId: view.u16(),
      numNamedParameters: view.u16(),
      firstParamUiLabelNameId: view.u16(),
    }
    const charCount = view.u16()
    const characters: number[] = []
    for (let i = 0; i < charCount; i++) characters.push(view.u24())
    return { ...params, characters }
  }

  throw new Error(`Feature '${featureTag}' has parameters of unknown layout`)
}

export function writeFeatureParams(
  writer: Writer,
  params: FeatureParams,
): void {
  if ('designSize' in params) {
    writer.u16(params.designSize)
    writer.u16(params.subfamilyId)
    writer.u16(params.subfamilyNameId)
    writer.u16(params.rangeStart)
    writer.u16(params.rangeEnd)
  } else if ('uiNameId' in params) {
    writer.u16(params.version)
    writer.u16(params.uiNameId)
  } else {
    writer.u16(params.format)
    writer.u16(params.featUiLabelNameId)
    writer.u16(params.featUiTooltipTextNameId)
    writer.u16(params.sampleTextNameId)
    writer.u16(params.numNamedParameters)
    writer.u16(params.firstParamUiLabelNameId)
    writer.u16(params.characters.length)
    for (const c of params.characters) writer.u24(c)
  }
}
