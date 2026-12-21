# 0006 — Building fonts from a description

## Background

0004 put logic that spans tables in a compile / derive layer of free functions in `fns/`, starting with `compileGlyfLoca`. It listed what else belongs there for glyph data: head's bounding box, the maxp maximums, and hmtx left side bearings. That leaves two questions:

1. What do these functions take and return? They could take a `Font` and return its tables recalculated, or take glyphs and return only the values that follow from them.
2. What does someone making a font from scratch write? Everything so far works with tables, and a person making a font shouldn't have to know which tables a font needs or how they depend on each other.

## How other libraries do it

- **opentype.js** takes a description: `new Font({ familyName, styleName, unitsPerEm, ascender, descender, glyphs })`, where each glyph has a name, code points, an advance width and a path. `toArrayBuffer()` writes every table, and the caller never sees one.
- **fontmake** compiles a UFO source with ufo2ft. UFO is the source format most font editors read and write: a font info file (names, vertical metrics, weight, dates and so on) and one file per glyph (contours, components, advance and code points). ufo2ft derives every table from it.
- **fontTools' `FontBuilder`** is in between: a `setup` call per table (`setupGlyf`, `setupHorizontalMetrics`, `setupNameTable` and so on), each filling in defaults. The caller still assembles tables. When saving, fontTools can recalculate head's bounds and the maxp and hhea fields that depend on the glyphs (`recalcBBoxes`), leaving maxp's hinting fields alone.

## Decision

Two levels, the second built only from the first and the table writers.

### Derive functions

Free functions in `fns/` that take glyphs and return only the values that follow from them, shaped like parts of tables. Editing a font merges them with a spread:

```ts
const glyphs = font.getTable('glyf')
const bounds = computeGlyfBounds(glyphs)
const head = { ...font.getTable('head'), ...computeFontBounds(bounds) }
const maxp = { ...font.getTable('maxp'), ...computeGlyfMaxp(glyphs) }
const { hmtx, hhea } = compileHorizontalMetrics(advanceWidths, bounds)
```

- **Glyph ids are array indexes.** The glyf table has no ids of its own: glyph _i_ is the _i_th glyph loca points to, and composites refer to their components by id. Functions that look up components take either an array or a `GlyfTable` read from a font. Only these functions see ids; a description refers to glyphs by name (below).
- **Each glyph's bounds are computed once** and passed to the functions that need them, so head's bounds, the left side bearings and hhea's minimums agree. They're measured from points, not the bounds a glyph stores, so they're right for glyphs that were built or edited. Glyphs without points have null bounds, never zeros, which would count as a point at the origin. CFF glyphs from `getGlyph` have zero bounds when they're empty, so compiling CFF will need its own bounds function that follows the same rule.
- **maxp's hinting fields stay as the font has them.** Stack, storage, function and twilight point counts depend on what the hinting programs do, which only running them can tell. fontTools leaves them alone too. `maxSizeOfInstructions` can be read from the glyphs, so it's computed. A font built without hinting, like most fonts built from scratch, gets the values fontTools' `FontBuilder` writes: `maxZones` 2 and the rest 0. A description with hinting programs would have to give them, until the hinting VM can find them by running the programs.
- **There's no function that takes a `Font` and returns its tables recalculated.** It would have to guess which tables the caller changed, and the spreads already do the job.

### Compiling a description

`compileFont(source: FontSource): Uint8Array` takes a description of the font and returns its bytes. `FontSource` is modeled on UFO's font info and glyphs, taking only the fields otfjs needs:

```ts
interface FontSource {
  familyName: string
  styleName?: string
  version?: number
  unitsPerEm: number
  ascender: number
  descender: number
  // … other UFO font info: line gap, x-height, cap height,
  // italic angle, underline, weight, dates, copyright

  glyphs: GlyphSource[] // the first is .notdef
  kerning?: { left: string; right: string; value: number }[]
}

interface GlyphSource {
  name: string
  advanceWidth: number
  codePoints?: number[]
  contours?: Point[][]
  components?: { glyph: string; transform?: Matrix }[]
  instructions?: Uint8Array
}
```

Glyphs refer to each other by name, so the caller never sees glyph ids, and adding a glyph never means renumbering others. `compileFont` chooses the glyph order. Order affects size, so it could choose one that saves bytes: consecutive code points on consecutive ids need fewer cmap segments, glyphs sharing an advance at the end store it once in hmtx, and coverage tables and class definitions are smaller when their glyphs fall in ranges.

`codePoints` is a list because one glyph can stand for several code points, like the space and no-break space. Ligatures aren't in cmap: they're GSUB substitutions from a sequence of glyphs to one glyph, which UFO keeps in its feature file. A description can't include them until GSUB is generated. Every table is derived from the description: glyf and loca, head, maxp, hmtx and hhea, cmap, OS/2's fields that depend on glyphs, post's glyph names, and the name records.

Following UFO answers questions about what belongs in the description and what it's called, and a later UFO reader would map onto it directly.

### Order

1. The glyph derive functions: `computeGlyfBounds`, `computeFontBounds`, `computeGlyfMaxp` and `compileHorizontalMetrics`.
2. `compileCmap` (format 4, plus format 12 when a code point is above U+FFFF), and OS/2's fields that depend on glyphs (`xAvgCharWidth`, `usFirstCharIndex`, `usLastCharIndex`, Unicode ranges). `compileCmap` returns a table object, not bytes, since nothing else has to be written with it. Format 4's segments are chosen to make it as small as possible. The code page bits are left for `compileFont`, which can start with zeros; the Unicode range bits aren't, since some Windows software uses them to decide which scripts a font covers.
3. `FontSource` and `compileFont`, with a pixel font built from scratch as the end-to-end test.

## Current state

- **Glyph derive functions:** implemented (#80).
- **`compileCmap` and the OS/2 derive functions:** implemented.
- **Not started:** `FontSource` and `compileFont`.
