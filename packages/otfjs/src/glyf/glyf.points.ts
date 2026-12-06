// The points of a simple glyph: flags with repeat counts, then x and y
// coordinates that are 1 or 2 bytes depending on the flags. The schema
// can't describe these, so the generated glyf reader and writer call these
// functions for them.
// https://learn.microsoft.com/en-us/typography/opentype/spec/glyf#simple-glyph-description

import type { Reader, Writer } from '@otfjs/buffer'

import { GlyfFlags } from '../tables/glyf.gen.js'
import type { Point } from '../types.js'

export interface GlyfPoints {
  points: Point[]
  /** Whether contours may overlap, from the first point's flags. */
  contoursOverlap: boolean
}

export function readGlyfPoints(
  view: Reader,
  endPtsOfContours: number[],
): GlyfPoints {
  if (endPtsOfContours.length === 0) {
    return { points: [], contoursOverlap: false }
  }

  const numPoints = endPtsOfContours[endPtsOfContours.length - 1] + 1
  const flags = readFlags(numPoints, view)
  return {
    points: readPoints(flags, view),
    contoursOverlap: new GlyfFlags(flags[0]).contoursOverlap,
  }
}

/**
 * Writes each point's flags, then its x and y deltas. Allocates only the
 * flag bytes: the flags say how each delta is stored, so the coordinates
 * are written in later passes over the points.
 */
export function writeGlyfPoints(writer: Writer, glyph: GlyfPoints): void {
  const { points } = glyph
  const count = points.length
  const flags = new Uint8Array(count)
  const flag = new GlyfFlags()

  let lastX = 0
  let lastY = 0
  for (let i = 0; i < count; ++i) {
    const { x, y, onCurve } = points[i]
    flag.value = 0
    flag.onCurvePoint = onCurve
    // The spec says OVERLAP_SIMPLE should only be set on the first flag
    flag.contoursOverlap = i === 0 && glyph.contoursOverlap

    const dx = x - lastX
    if (dx === 0) {
      flag.xIsSameOrPositiveXShortVector = true
    } else if (Math.abs(dx) < 256) {
      flag.xShortVector = true
      flag.xIsSameOrPositiveXShortVector = dx > 0
    }

    const dy = y - lastY
    if (dy === 0) {
      flag.yIsSameOrPositiveYShortVector = true
    } else if (Math.abs(dy) < 256) {
      flag.yShortVector = true
      flag.yIsSameOrPositiveYShortVector = dy > 0
    }

    flags[i] = flag.value
    lastX = x
    lastY = y
  }

  writeFlags(writer, flags)

  let last = 0
  for (let i = 0; i < count; ++i) {
    flag.value = flags[i]
    const { x } = points[i]
    if (flag.xShortVector) writer.u8(Math.abs(x - last))
    else if (!flag.xIsSameOrPositiveXShortVector) writer.i16(x - last)
    last = x
  }

  last = 0
  for (let i = 0; i < count; ++i) {
    flag.value = flags[i]
    const { y } = points[i]
    if (flag.yShortVector) writer.u8(Math.abs(y - last))
    else if (!flag.yIsSameOrPositiveYShortVector) writer.i16(y - last)
    last = y
  }
}

/**
 * The raw flag bytes, one per point, with repeats expanded. They're kept
 * as bytes rather than `GlyfFlags` objects to avoid an allocation per
 * point; wrap one in a `GlyfFlags` to read it.
 */
function readFlags(count: number, view: Reader) {
  const flags = new Uint8Array(count)
  const flag = new GlyfFlags()

  for (let i = 0; i < count;) {
    flag.value = flags[i++] = view.u8()

    if (flag.repeat) {
      const end = Math.min(count, i + view.u8())
      flags.fill(flag.value, i, end)
      i = end
    }
  }

  return flags
}

/**
 * Read the x then y coordinate deltas, accumulating them into absolute
 * points.
 */
function readPoints(flags: Uint8Array, view: Reader) {
  const count = flags.length
  const points = new Array<Point>(count)
  const flag = new GlyfFlags()

  let x = 0
  for (let i = 0; i < count; ++i) {
    flag.value = flags[i]

    if (flag.xShortVector) {
      const dx = view.u8()
      x += flag.xIsSameOrPositiveXShortVector ? dx : -dx
    } else if (!flag.xIsSameOrPositiveXShortVector) {
      x += view.i16()
    }

    points[i] = { x, y: 0, onCurve: flag.onCurvePoint }
  }

  let y = 0
  for (let i = 0; i < count; ++i) {
    flag.value = flags[i]

    if (flag.yShortVector) {
      const dy = view.u8()
      y += flag.yIsSameOrPositiveYShortVector ? dy : -dy
    } else if (!flag.yIsSameOrPositiveYShortVector) {
      y += view.i16()
    }

    points[i].y = y
  }

  return points
}

/** Writes flag bytes, storing runs of the same flag as one with a repeat. */
function writeFlags(writer: Writer, flags: Uint8Array) {
  const flag = new GlyfFlags()

  for (let i = 0; i < flags.length;) {
    let end = i + 1
    // the repeat count is a single byte, so start a new run after 255
    while (end < flags.length && flags[end] === flags[i] && end - i <= 255) {
      ++end
    }

    const repeat = end - i - 1
    flag.value = flags[i]
    flag.repeat = repeat > 0
    writer.u8(flag.value)
    if (repeat) writer.u8(repeat)
    i = end
  }
}
