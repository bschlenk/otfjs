import fs from 'node:fs/promises'
import path from 'node:path'

import { glob } from 'tinyglobby'

import { generate } from './generate.js'

run().catch((err) => {
  console.error(err)
  process.exit(1)
})

async function run() {
  const pattern = process.argv[2]
  const outDir = process.argv[3]

  if (!pattern) {
    console.error('Usage: buffer-gen <glob-pattern> [output-dir]')
    process.exit(1)
  }

  const files = await glob(pattern)

  for (const file of files) {
    await processFile(file, outDir)
  }
}

async function processFile(filePath: string, outDir?: string) {
  const module = await loadFile(filePath)
  const generated = generate(module, path.relative(process.cwd(), filePath))
  if (generated === null) return

  const baseName = path.basename(filePath).replace(/\.ts$/, '.gen.ts')
  const outPath =
    outDir ? path.join(outDir, baseName) : filePath.replace(/\.ts$/, '.gen.ts')

  const existing = await fs.readFile(outPath, 'utf8').catch(() => null)
  if (existing !== generated) {
    await fs.writeFile(outPath, generated)
    console.log(`generated ${path.relative(process.cwd(), outPath)}`)
  }
}

function loadFile(filePath: string): Promise<Record<string, unknown>> {
  return import(path.resolve(filePath))
}
