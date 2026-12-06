// The points of a simple glyph: flags with repeat counts, then x and y
// coordinates that are 1 or 2 bytes depending on the flags. The schema
// can't describe these, so the generated glyf reader and writer call these
// functions for them.
// https://learn.microsoft.com/en-us/typography/opentype/spec/glyf#simple-glyph-description

import * as vec from '@bschlenk/vec'
import type { Reader, Writer } from '@otfjs/buffer'

import { GlyfFlags } from '../tables/glyf.gen.js'
import type { Point } from '../types.js'

export interface GlyfPoints {
  points: Point[]
  /** Whether contours may overlap, from the first point's flags. */
  contoursOverlap: boolean
}

interface FlagRun {
  flags: GlyfFlags
  repeat: number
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

export function writeGlyfPoints(writer: Writer, glyph: GlyfPoints): void {
  const flagsArray: GlyfFlags[] = []
  const xCoordinates: number[] = []
  const yCoordinates: number[] = []

  let lastPoint = vec.ZERO

  for (let i = 0; i < glyph.points.length; ++i) {
    const point = glyph.points[i]
    const flag = new GlyfFlags()
    flag.onCurvePoint = point.onCurve
    // The spec says OVERLAP_SIMPLE should only be set on the first flag
    flag.contoursOverlap = i === 0 && glyph.contoursOverlap

    const { x, y } = vec.subtract(point, lastPoint)

    if (x === 0) {
      flag.xIsSameOrPositiveXShortVector = true
    } else {
      const smallX = Math.abs(x)
      if (smallX < 256) {
        flag.xShortVector = true
        flag.xIsSameOrPositiveXShortVector = x >= 0
        xCoordinates.push(smallX)
      } else {
        xCoordinates.push(x)
      }
    }

    if (y === 0) {
      flag.yIsSameOrPositiveYShortVector = true
    } else {
      const smallY = Math.abs(y)
      if (smallY < 256) {
        flag.yShortVector = true
        flag.yIsSameOrPositiveYShortVector = y >= 0
        yCoordinates.push(smallY)
      } else {
        yCoordinates.push(y)
      }
    }

    flagsArray.push(flag)

    lastPoint = point
  }

  const flagRuns: FlagRun[] = []

  for (const flags of flagsArray) {
    const lastRun = flagRuns[flagRuns.length - 1]

    // the repeat count is a single byte, so start a new run after 255
    if (lastRun?.flags.value === flags.value && lastRun.repeat < 255) {
      lastRun.repeat++
    } else {
      flagRuns.push({ flags, repeat: 0 })
    }
  }

  for (const { flags, repeat } of flagRuns) {
    if (repeat) flags.repeat = true
    writer.u8(flags.value)
    if (repeat) writer.u8(repeat)
  }

  const writeCoord = (val: number) => {
    if (val < 0 || val > 255) {
      writer.i16(val)
    } else {
      writer.u8(val)
    }
  }

  xCoordinates.forEach(writeCoord)
  yCoordinates.forEach(writeCoord)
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
