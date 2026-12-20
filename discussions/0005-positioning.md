# 0005 — Positioning

## Background

otfjs will eventually need to explain why someone would pick it over fontkit or opentype.js. This records where we think it's headed. It isn't public positioning yet. That should wait until more of the library is implemented and there are benchmarks (#67), so any comparison is an honest one.

## What otfjs focuses on

- **Tree-shaking.** Tables are read through injectable `TableReader`s and `TableWriter`s (0002), and everything else is a free function in `fns/` (0001), so a bundle only contains what it uses. `tree-shaking.test.ts` checks this. A bundle that only looks up glyph ids is 4.2 KB, down from 23 KB before that work.
- **Performance.** Tables are read lazily and cached, and glyf glyphs are decoded only when asked for. No performance claims until #67 measures otfjs against fontkit and opentype.js on the same fonts.
- **Completeness.** Reading and writing the whole format, with round trips that give back the same font (0004), in TypeScript with typed plain data. "fontTools for the web" is the goal.

- **Smaller output.** Where the format leaves a choice, the writers make the smallest table every reader handles, rather than the one other tools have settled on. Each is measured against the original fonts and fontTools, on the local fonts, and read back with fontTools or HarfBuzz to check nothing changed. So far:
  - **cmap format 4** is 9.2% smaller than the originals in total, and none is larger (#82). fontTools gives about the originals' size. The gain is from filling small gaps between code points with zeros, which costs less than starting a new segment.
  - **GPOS** is 0.19% smaller than the originals in total (#79), mostly from leaving out extension lookups the original compilers didn't need. 10 tables are still larger than the original, by up to 3.75%.

The inspection and debugging tools, such as the hinting VM and the UI, are a further strength.

## Gaps to close before comparing

Compared with fontkit, otfjs currently has:

- no shaping and no GSUB
- partial GPOS and COLR support
- no variable fonts and no CFF2 (#64)
- writers for only some tables (0004)

## Revisit when

Benchmarks exist and the gaps above are mostly closed. At that point, move a claimed version of this into the README.
