import { MAX_COMPONENT_DEPTH } from '../glyf/glyf.flatten.js'
import { asGlyfTable } from '../glyf/glyf.table.js'
import type { GlyfTable } from '../tables/glyf.js'
import type { MaxpTable10 } from '../tables/maxp.js'
import type { Glyf } from '../types.js'
import { assert } from '../utils/utils.js'

/** The maxp fields that depend only on the glyphs. */
export type GlyfMaxp = Pick<
  MaxpTable10,
  | 'numGlyphs'
  | 'maxPoints'
  | 'maxContours'
  | 'maxCompositePoints'
  | 'maxCompositeContours'
  | 'maxComponentElements'
  | 'maxComponentDepth'
  | 'maxSizeOfInstructions'
>

interface Counts {
  points: number
  contours: number
  depth: number
}

/**
 * The maxp fields found from the glyphs: the most points and contours in a
 * simple glyph, and in a composite glyph with its components merged; the
 * most components a composite lists, and how deeply they nest; and the
 * longest glyph instructions.
 *
 * The other maxp fields describe what the hinting programs need, like
 * stack and storage sizes, and only running the programs can tell. Keep
 * those from the font's maxp table, as fontTools does when it recalculates.
 *
 * Takes glyphs in glyph id order: an array, whose indexes are the ids, or
 * a glyf table read from a font.
 */
export function computeGlyfMaxp(glyphs: readonly Glyf[] | GlyfTable): GlyfMaxp {
  const glyf = asGlyfTable(glyphs)
  const counts = new Array<Counts | undefined>(glyf.numGlyphs)
  const maxp: GlyfMaxp = {
    numGlyphs: glyf.numGlyphs,
    maxPoints: 0,
    maxContours: 0,
    maxCompositePoints: 0,
    maxCompositeContours: 0,
    maxComponentElements: 0,
    maxComponentDepth: 0,
    maxSizeOfInstructions: 0,
  }

  for (let id = 0; id < glyf.numGlyphs; ++id) {
    const glyph = glyf.get(id)
    const c = countGlyph(glyf, id, counts, 0)
    maxp.maxSizeOfInstructions = Math.max(
      maxp.maxSizeOfInstructions,
      glyph.instructions.length,
    )

    if (glyph.type === 'simple') {
      maxp.maxPoints = Math.max(maxp.maxPoints, c.points)
      maxp.maxContours = Math.max(maxp.maxContours, c.contours)
    } else {
      maxp.maxCompositePoints = Math.max(maxp.maxCompositePoints, c.points)
      maxp.maxCompositeContours = Math.max(
        maxp.maxCompositeContours,
        c.contours,
      )
      maxp.maxComponentElements = Math.max(
        maxp.maxComponentElements,
        glyph.components.length,
      )
      maxp.maxComponentDepth = Math.max(maxp.maxComponentDepth, c.depth)
    }
  }

  return maxp
}

/**
 * A glyph's points and contours with its components merged, and how
 * deeply its components nest: 0 for a simple glyph, 1 for a composite of
 * simple glyphs. Each glyph is counted once.
 */
function countGlyph(
  glyf: GlyfTable,
  id: number,
  counts: (Counts | undefined)[],
  depth: number,
): Counts {
  const counted = counts[id]
  if (counted) return counted

  assert(
    depth < MAX_COMPONENT_DEPTH,
    `Composite glyph ${id} nests too deeply; its components may form a cycle`,
  )

  const glyph = glyf.get(id)
  const c: Counts = { points: 0, contours: 0, depth: 0 }
  if (glyph.type === 'simple') {
    c.points = glyph.points.length
    c.contours = glyph.endPtsOfContours.length
  } else {
    for (const component of glyph.components) {
      const child = countGlyph(glyf, component.glyphIndex, counts, depth + 1)
      c.points += child.points
      c.contours += child.contours
      c.depth = Math.max(c.depth, child.depth + 1)
    }
  }

  return (counts[id] = c)
}
