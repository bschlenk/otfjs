# 0004 — Declarative table definitions and font compilation

## Background

0002 gave every table a `TableReader` and, where one exists, a `TableWriter`. Two questions came out of that work:

1. Many tables (`CPAL`, `COLR`, `GPOS`, `CFF `, `cvt `, `fpgm`, `prep`) have no writer, and most of them can't be described with `@otfjs/buffer-gen`. Should buffer-gen grow until it can describe them, and is there an existing declarative approach to build on?
2. Some tables can't be written in isolation. Writing `glyf` decides what goes in `loca`, and the loca format has to match `head.indexToLocFormat`. Glyph data also feeds the bounding box in `head`, the maximums in `maxp`, and the left side bearings in `hmtx`. Where does that cross-table logic live, given that a `TableWriter` only sees its own table?

## How other libraries do it

Surveyed November 2026 by reading each repository's source on GitHub. Points not verified from source are marked as such.

### fontations (Rust; Google's `read-fonts` / `write-fonts`; MIT or Apache-2.0)

The most declarative of the three. Tables are described in a small definition language (`resources/codegen_inputs/*.rs`, Rust tokens processed by a generator) that emits both reading and writing code. There are 54 table definitions, covering almost the whole spec: cmap, the layout tables (GSUB, GPOS, GDEF), COLR, CPAL, name, post, OS/2, the variation tables, and CFF/CFF2.

Exceptions:

- `loca` has no definition and is hand-written.
- `glyf` is defined only down to `glyph_data: [u8]`; the coordinates are decoded by hand. glyf is read-only in the generator, and the glyf and loca writers are hand-written.
- About 16 tables have read-only definitions (glyf, svg, the bitmap tables, kern, the AAT tables).
- Unverified: how much of the CFF support is generated rather than hand-written, and whether write-fonts has a combined `GlyfLocaBuilder`.

The language's main features:

- **Offsets:** `subtable_offset: Offset32<CmapSubtable>`, with `#[nullable]` for optional ones.
- **Counts:** from a field (`#[count($num_tables)]`), computed (`#[count(half($seg_count_x2))]`), to the end of the table (`#[count(..)] data: [u8]`), or a literal.
- **Format dispatch:** `format u16 CmapSubtable { Format0(Cmap0), Format4(Cmap4), … }`, or `#[match_if($format < 0)]` for glyf's simple-versus-composite split.
- **Versions and flags:** `#[since_version(1)]` for fields added in later versions, `#[if_flag($flags, X)]` for fields present only when a flag is set.
- **Values from other tables:** `#[read_args(num_glyphs: u16)]`.
- **Fields derived on write:** `#[compile(array_len($records))] num_tables: u16` recomputes counts and lengths instead of trusting stored values.
- **Escape hatches:** `#[read_with]`, `#[compile_with]` and `#[skip_font_write]`, so one awkward part of a table doesn't force the whole table to be hand-written. `meta` is an example: its header and data map records are generated, and `#[read_offset_with($tag, $data_length)]` hands each data block to a small hand-written reader that splits `dlng`/`slng` into tags and keeps other tags as raw bytes.

### fontTools (Python)

- **Declarative:** the layout-style tables (GSUB, GPOS, GDEF, MATH, COLR, the AAT tables, and others) are rows in one large data file, `otData.py`. Simple tables like head and hhea use struct format strings.
- **Hand-written:** glyf, loca, cmap, name, the bodies of post's formats, kern, and CFF (a separate library, `cffLib`).
- **Cross-table logic lives in the tables.** Each table's `compile(font)` receives the whole font. Compiling glyf updates loca, loca picks its format from the offsets, and options like `recalcBBoxes` update head, maxp and hhea at save time.
- **Writing offsets** builds a tree of writers, shares identical subtables, and has a recovery path for 16-bit offset overflow in large GSUB/GPOS tables.

### fontkit (JavaScript, with the restructure struct library; MIT)

- **Declarative:** most tables, using restructure, which interprets struct definitions at runtime and supports offsets for both reading and writing.
- **Hand-written:** glyf decoding (`src/glyph/TTFGlyph.js`) and CFF (`src/cff/`, which wasn't opened to confirm whether it uses restructure).
- **loca** is declarative but needs hooks that halve or double the offsets for the short format.
- **Writing** only happens through the subsetter, which writes glyf as raw glyph bytes.

### What they have in common

No library is fully declarative. The same pieces are hand-written everywhere:

- **glyf coordinates:** flags with repeat counts, and coordinates that are 1 or 2 bytes depending on those flags.
- **CFF:** a different encoding entirely.
- **loca:** its format comes from another table.
- **Usually also:** cmap lookup logic, name string decoding, and post glyph names.

## Decision

### Extend buffer-gen, using fontations as the design reference

We won't adopt any of these directly:

- **fontations** generates Rust.
- **restructure** is JS and MIT-licensed, but it interprets definitions at runtime, so there are no generated TypeScript types, and it relies on getters for laziness. That loses buffer-gen's typed interfaces and plain functions that can be tree-shaken.

buffer-gen already covers structs, versioned variants, additive versions (fontations' `since_version`), flags, arrays counted by a field, fixed values, reserved fields, and byte blocks. These are the features to add, in order:

1. **Count to end of table, and values passed in from other tables.** Generates cvt, fpgm and prep, and lets hmtx and loca be generated without hand-written wrappers.
2. **Offsets (16- and 32-bit, nullable) and format dispatch.** CPAL and meta, then cmap (replacing the hand-written version), then COLR v0. meta is the simplest table with offsets: one 32-bit offset and length per record, pointing at a block of bytes, with no sharing or overflow. Its `dlng`/`slng` parsing stays hand-written in the `meta.ts` wrapper, as in fontations; fontTools writes the whole table by hand, and fontkit doesn't support it.
3. **Flag-conditional fields, computed counts, fields derived on write, and escape hatches.** The glyf glyph header and composite components, leaving only coordinate encoding hand-written, which is the same split fontations makes.
4. **Later:** COLR v1 paints and GPOS.

Writing offsets is the hard part. A simple writer that lays out each subtable after its parent is fine for CPAL, cmap and COLR v0. GPOS will eventually need subtable sharing and 16-bit offset overflow handling like fontTools has, which is one reason it comes last.

Generated code plugs into the existing `TableReader` / `TableWriter` layer: buffer-gen supplies more of the read and write functions behind the same reader and writer objects.

### Three layers for writing fonts

1. **Codec layer (0002).** A `TableReader` or `TableWriter` converts one table to or from bytes and recalculates nothing: a writer writes the table object it's given. Tables without a writer, or that weren't changed, pass through as their original bytes (`FontHandle.getTableView`), which is how fontTools treats tables it doesn't understand.
2. **Compile / derive layer.** Free functions that take higher-level data and return a consistent set of table objects. They live in `fns/`, one per file, so consumers only pay for what they import. This is fontTools' cross-table logic, made explicit and separately importable instead of hidden inside each table's `compile`. The first one is `compileGlyfLoca(glyphs)`, which returns the glyf bytes, the loca offsets, and the `indexToLocFormat` that head must use. Recalculating head's bounding box, the maxp maximums, and hmtx left side bearings belong here too. 0006 describes these, and building a whole font on top of them.
3. **Assembly layer.** `buildFont` takes the final bytes for each table and writes the sfnt table directory and checksums.

### glyf and loca

- `GlyfTable` is the raw form with composite glyphs intact. `getGlyph` stays the way to read glyphs: one at a time, returning flattened `Glyph`s.
- There was no `GlyfTableReader` at first (since added, see below). Decoding every glyph up front is the wrong default when nearly every caller wants a few glyphs, and `Font.getTable('glyf')` would make that easy to do by accident. The planned replacement is a lazy, cached reader: `GlyfTable` becomes `{ numGlyphs, get(id) }`, keeping the raw bytes and decoding a glyph only when it's asked for, as fontTools does. `getGlyph` would then use it and gain per-glyph caching, and the writer could pass through the bytes of glyphs that were never decoded.
- `GlyfTableWriter` fits `TableWriter<Iterable<Glyf>>`. 0002 originally said glyf couldn't fit `write(data: T)`. That was a statement about the old `writeGlyfTable(glyphs, loca)` signature, not about the table.
- `LocaTable` stays `number[]` (byte offsets). The format is an encoding detail derived from the offsets, as in fontTools: `LocaTableWriter` uses the short format whenever the offsets allow it, and `locaFormatFor(offsets)` tells callers what to put in `head.indexToLocFormat`. Code that must keep a specific format, such as WOFF2 decoding, calls `writeLocaTable(offsets, format)` directly.
- Code building a font should call `compileGlyfLoca`, which encodes each glyph once and returns both tables together, instead of calling the two writers separately.

## Current state

- **Implemented:** the glyf/loca part of the decision (`GlyfTableWriter`, `LocaTableWriter`, `locaFormatFor`, `compileGlyfLoca`). WOFF2 decoding uses `compileGlyfLoca` with the format from the WOFF2 header. Checked locally on 600 fonts: reading every glyph, recompiling glyf and loca, and rebuilding the font gives back identical glyphs.
- **Implemented later:** the lazy glyf reader. `GlyfTable` is `{ numGlyphs, get(id) }` and iterable, `GlyfTableReader` is a default reader, `getGlyph` flattens through it with `flattenGlyf`, and the writers take any `Iterable<Glyf>`, copying the stored bytes of glyphs read from a font that were never decoded. Checked locally on 1,980 fonts: `getGlyph` matches the previous version for all 3.1M glyphs, and rebuilding each font with glyf and loca written either way gives back identical glyphs.
- **buffer-gen step 1:** arrays and bytes can run to the end of the table (`s.toEnd`), structs take args for values from other tables (`s.struct(name, fields, { args })`), array counts can be arithmetic expressions over fields and args, and `s.whole` describes a table that is a single array or block of bytes. cvt, fpgm, prep and hmtx are generated, and each gained a writer. Checked locally on 1,984 fonts: writing each of these tables gives back the original bytes. loca stays hand-written, as in fontations: choosing between u16 and u32 offsets by an arg, and halving or doubling the short ones, needs format dispatch and escape hatches from step 2.
- **buffer-gen step 2, offsets:** `s.offset16` and `s.offset32` point to a struct, an array or bytes, optionally nullable, and offsets to bytes can name a field holding their length. Reading follows each offset once its struct is read; the interface holds the target itself. Writing uses `Writer.table`, which writes each table's targets after it, in field order, and fills in the offsets. Offsets in structs read inline, like records in an array, are relative to the enclosing table, as in fontations. meta's data maps and CPAL are generated. Checked locally: meta reads and writes the same as the hand-written version on 138 fonts, and CPAL gives the same palettes on 23 fonts and round-trips; 20 of them re-encode to their original bytes, and the other 3 store their palette types before the color records.
- **buffer-gen step 2, format dispatch and cmap:** `s.format` dispatches on a leading format field, like `s.versioned` on a version, and either can be an offset target. cmap also needed some of step 3: `s.length` (a struct's own length, filled in once it and its offsets' targets are written), `s.computed` (fields writers compute from the data, like format 4's `segCountX2` and binary search fields), `s.leadingCount` (format 14's UVS tables), and `s.typed` (`PlatformId`). Offsets to structs are read with `Reader.follow`, so records pointing at the same subtable share one object, and `Writer.table` writes a target once when several offsets share it, by object or by identical bytes. cmap is generated, and formats 0, 6, 10 and 13 are parsed now; 2 and 8 keep their bytes. Checked locally on 1,998 fonts: formats 4, 12 and 14 read the same as the hand-written version, subtables are shared the same way, and every table writes the same bytes as the hand-written writer. Reading and writing are within about 20% and 5% of its speed.
- **Moved to step 4:** COLR v0. `colr.ts` reads v0 and v1 together, so it's better generated with the v1 paints.
- **buffer-gen step 3, glyf:** the glyf glyph header and composite components are generated, leaving only point coordinates hand-written. That took four features:
  - **Escape hatches:** `s.custom(name, from, { args, spread })` reads and writes a field with hand-written `read${name}` and `write${name}`, like fontations' `#[read_with]` and `#[compile_with]`. With `spread`, the type's fields are part of the struct, so `GlyfSimple` extends `GlyfPoints` (`points` and `contoursOverlap`) from `glyf.points.ts`.
  - **Dispatch by predicate:** `s.match(name, field, type, variants)`, like fontations' `#[match_if]`. Each variant has a condition on the leading field (`$numberOfContours < 0`), an expression writers derive it from (`$endPtsOfContours.length`, or `-1`), and a tag for the interface's `type` field, so the public `Glyf` types keep `type: 'simple' | 'composite'`. Its writer writes into the parent's writer, since glyphs are records in a larger table.
  - **Arrays that run until a flag is clear:** `s.whileFlag('flags', 'moreComponents')`, read with `Reader.arrayWhile`. Writers derive the flag: the element writer takes a `more_` argument, and sets or clears the bit without touching the caller's flags.
  - **Flag-conditional fields:** `s.select(cases, otherwise)` picks a field's type by conditions (a component's i16, u16, i8 or u8 arguments), `s.when(cond, field)` makes an array or bytes conditional (composite instructions, present if any component has `weHaveInstructions`; writers throw if they're given instructions no component asks for), and counts can be conditional expressions over flags (`'flags.weHaveAScale ? 1 : …'`). Conditions use `$name`, like `s.computed`, because writers evaluate them too. Bytes can also have a leading count.

  Generating the component was simpler than an escape hatch for it: its schema is 20 lines, and the generated reader and writer are flat and about as long as the hand-written ones were. `readGlyf` and the glyf writer stay hand-written wrappers that handle empty glyphs (zero bytes), and `LazyGlyfTable` and stored-bytes passthrough are unchanged. One behavior change: composites with a `numberOfContours` below −1 are read as composites rather than rejected. Checked locally on 1,993 fonts (3.1M glyphs, 663,000 of them composites): every glyph reads the same as the hand-written version, every glyf table writes the same bytes, and glyphs round-trip. Reading and writing are as fast as the hand-written version, or a few percent faster.

- **buffer-gen step 4, COLR:** COLR v0 and v1 are generated, including the variable paint formats, the clip list, and the variation index map and item variation store, which no local font uses, so they're only tested with a synthetic table. The table mirrors the spec, and `ColrTable` has a writer now. Rendering goes through `fns/`: `getColorGlyph(font, glyphId)` builds the tree `svg.ts` draws from the generated paints, reading variable paints at the default instance, and `hasColorGlyph` replaces the class method. This took:
  - **Sharing targets across tables.** Thousands of COLR paint tables point to the same children, so `Writer.table` now writes each target on its own and shares identical ones across everything the table points to, laying each out after every table that points to it, like fontTools. Before, it only shared a table's direct targets, by comparing bytes with every earlier one. For trees, the new layout is the same as the old one: cmap, CPAL and meta write the same bytes as before on every local font, and writing cmap is within about 5% of the old speed. Targets are written one after another into one scratch writer per table, then copied into place.
  - **`s.offset24`**, offsets as array elements (the layer list), and offset targets given as a function, for paints that point to paints.

  Checked locally on the 22 fonts with COLR (7 v0, 15 v1): all 18,742 color glyphs give the same tree and the same SVG as the hand-written version, and every table round-trips. Re-encoding gives the original size, though not the same bytes, since the targets are laid out in a different order. Reading Noto Color Emoji's whole table takes about 20–35ms, where the old class read only the header and walked paints on demand, so building every glyph's tree takes 32ms instead of 20ms; rendering every glyph to SVG takes the same time either way.

- **buffer-gen step 4, GPOS:** GPOS is generated, with every lookup type and subtable format, and the layout tables it shares with GSUB (ScriptList, FeatureList, LookupList, Coverage, ClassDef, Device and VariationIndex, the contextual lookups, and FeatureVariations) in `schema/layout/common.ts`. Lookups are a union by `lookupType`, and their subtables unions by format, replacing the `any[]` lists. Extension lookups (type 9) mirror the spec: their subtables hold the real ones. `GposTable` has a writer now. This took:
  - **Args for nested structs.** `s.with(struct, { arg: '$expr' })` passes values from the using struct, through arrays and offsets, like a ValueRecord's `valueFormat`, or the mark class count an anchor array is sized by. Writers check that arrays counted by an arg have that many elements.
  - **`s.when` on any field.** Fields left out are optional in the interface, so a ValueRecord has only the fields its format says it has, and writers throw if a field is missing or shouldn't be there.
  - **Dispatch on a named field** (`s.format(…, { field: 'lookupType' })`), inline as well as behind an offset, for extension subtables.
  - **Offsets to custom targets.** Feature parameters depend on the feature's tag (`size`, `ss01`–`ss20`, `cv01`–`cv99`), which the feature record holds, so they're read by hand-written functions in `layout/feature-params.ts`.
  - **Counts like `'glyphCount - 1'`** use `s.computed`, as cmap's `segCountX2` does: `glyphCount` is computed on write as `'$inputSequence.length + 1'`.
  - **Laying out subtables on their own.** `s.offset32(…, { separate: true })` wraps a target in its own `Writer.table`, so an extension subtable and its coverage and class definitions are written together, and `Writer.table` places targets only 32-bit offsets point to after the rest. COLR writes the same number of bytes as before, in a different order. (Since replaced by GPOS layout, below.)

  Checked locally on the 1,718 fonts with GPOS: every table reads, and 1,714 write and read back the same. fontTools decompiles each of those 1,714 to the same XML as the original. The other 4 overflow a 16-bit offset: 3 don't use extension lookups at all, and Harmattan's 1,677 extension lookups end up 2 bytes too far apart. Tables without extension lookups re-encode to their original size; those with them are 1.8% larger in total, and up to 47% larger for one font. The original compilers share coverage, class definitions and Device tables between extension subtables (1,871 objects across Tiro Devanagari Sanskrit's 74), placing each within reach of every subtable that uses it, and separate subtables can't. Reading every font's table takes about 0.6s in total, and writing about 1.4s.

- **GPOS layout:** every local GPOS table can be written now, smaller than the original in total, and tables too big for 16-bit offsets are restructured, with lookups moved behind extension lookups and subtables split, until they fit. In three parts:
  - **Ordering for reach.** `Writer.table` lays out targets in an order that keeps 16- and 24-bit offsets in reach. The table and each target only 32-bit offsets point to start a space, laid out in the order they were written, holding what they reach with shorter offsets. Within a space, of the targets whose parents have all been laid out, the one with the earliest deadline comes next: the last position the offsets to it reach, or the smallest of those with the same deadline. A lookup list's lookups come before their subtables, and a subtable's coverage before a larger class definition. Depth-first order, the old layout, put each lookup's subtree before the next lookup, which is what pushed Harmattan's last lookups out of reach. Two other orders did worse on the corpus: sorting by distance from the space's start, as HarfBuzz's repacker does, and choosing the next space by the deadlines of the targets it shares with earlier ones.
  - **Sharing across extension subtables.** `separate` is gone: an extension subtable's targets are shared with the rest of the table, like any other. A target shared by tables too far apart for all of them to reach it is written again for those it's out of reach of, and the layout is retried. If that isn't enough, `Writer.table` throws an `OffsetOverflowError` listing each offset that doesn't fit, with the keys of the targets leading to it, and `sizeOf(key)` for the size of a target and what it reaches with shorter offsets. `@otfjs/buffer` knows nothing about GPOS.
  - **Promoting and splitting.** `writeGposTable` is a hand-written wrapper around the generated writer. When the writer throws, `resolveGposOverflow` (`layout/gpos-overflow.ts`) uses the keys to find what doesn't fit, and returns a changed copy of the table. Subtables behind extension lookups whose own offsets don't fit are split, pair positioning by first glyph or first class, and mark-to-base by mark class, as HarfBuzz and fontTools split them. For everything else, the largest lookups not yet behind extension lookups move behind them, until their sizes add up to how far the offsets reach past what fits, so as few lookups as possible pay for the 8 bytes each subtable's extension takes. The wrapper writes the copy, and repeats until it fits or there's nothing left to change. Promoting every lookup involved in an overflow promoted many more than the original compilers did, and promoting every lookup made 1,640 tables larger.

  **Where promotion happens.** fontTools, HarfBuzz and fontations all promote and split when writing, without the caller asking: fontTools changes the caller's table in place and retries, and HarfBuzz and fontations rewrite the graph of encoded subtables, leaving the input alone. Whether a table fits depends on its size and layout, not on what it says, so asking callers to run a separate step first would make writing fail for valid tables. The writer does it here too, on a copy, so the caller's table doesn't change; that's like `LocaTableWriter` choosing loca's format. Rewriting a graph of encoded subtables, as HarfBuzz does, would save encoding the table again, but only for tables that overflow; that would need GPOS-specific code in `@otfjs/buffer`, or a hook for it, and measuring showed it isn't worth it.

  **Extension lookups are unwrapped when reading.** Since the writer decides which lookups need extension lookups, they're an encoding detail, like loca's format, and showing them would make every walk over lookups handle type 9, and make a table read back differ from the one written. `GposTable` holds `Lookup`s, which exclude `ExtensionLookup`, and `readGposTable` unwraps them. The spec's form stays available as `RawGposTable`, read and written with `readRawGposTable` and `writeRawGposTable`, for showing what a font stores; `writeGposTable` takes either. Other encoding choices, like coverage and class definition formats, value formats, and how a lookup's subtables are divided, are still visible; fontTools hides the first two, and that can be decided when a consumer needs it.

  Checked locally on the 1,718 fonts with GPOS: every table writes and reads back the same, and HarfBuzz shapes the same text the same way with the written table as with the original. The written tables are 0.19% smaller than the originals in total: 1,491 are the same size, 217 smaller, mostly from dropping extension lookups their compilers didn't need, and 10 larger, up to 3.75% for Montserrat Underline, where a target shared by subtables too far apart is written twice and the original compiler laid them out so it fit once. 1,592 tables are written on the first try, 76 on the second, and 7 take 3 to 8 tries; Harmattan, whose 1,677 lookups were all extension lookups, takes 8 tries and 330ms. Writing every table takes about 2.4s in total, against 1.4s without unwrapping, most of it in the tables that need promoting. Before unwrapping, fontTools decompiled each written table to the same XML as the original. Splitting isn't needed by any local font, so it's tested with synthetic tables. cmap, COLR, CPAL and meta write the same sizes as before on every local font.

- **Not started:** loca (optional; fontations hand-writes it too) and the other compile/derive functions.
