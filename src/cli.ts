#!/usr/bin/env node
import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ARCHETYPES } from './archetypes/index.js'
import { PRO_LAYOUTS, PRO_SAMPLE, proDeck } from './pro/layouts.js'
import { checkDeckFile, checkDeck, summarizeFindings } from './linter/index.js'
import { AMBIENT_EFFECTS, DEFAULT_SLIDE_DURATION, ENTRANCE_EFFECTS, KINETIC_MODES, MAX_SLIDE_DURATION, MIN_SLIDE_DURATION, MOTION_DIRECTIONS, MOTION_EASINGS, MOTION_PRESETS, SLIDE_TRANSITIONS, SPRING_PRESETS, motionReference } from './contract/motion.js'
import { loadDeck, resolveDeckFile } from './contract/loader.js'
import type { LintReport } from './contract/types.js'
import { buildPptx, isPptxMode } from './engine/pptx.js'
import { startPreviewServer } from './engine/preview.js'
import { exportDeckMp4, exportDeckPdf } from './engine/export.js'
import { startMcpServer } from './mcp/index.js'

const VERSION = '0.1.0'
const argv = process.argv.slice(2)
const command = argv[0] ?? 'help'
const commandArgs = argv.slice(1)

function hasFlag(name: string): boolean {
  return commandArgs.some((arg) => arg === `--${name}` || arg.startsWith(`--${name}=`))
}

function flagValue(name: string, short?: string): string | undefined {
  const keys = [`--${name}`, ...(short ? [short] : [])]
  for (let index = 0; index < commandArgs.length; index += 1) {
    const current = commandArgs[index]!
    for (const key of keys) {
      if (current.startsWith(`${key}=`)) return current.slice(key.length + 1)
      if (current === key) {
        const next = commandArgs[index + 1]
        return next && !next.startsWith('-') ? next : undefined
      }
    }
  }
  return undefined
}

function positional(): string[] {
  const out: string[] = []
  for (let index = 0; index < commandArgs.length; index += 1) {
    const current = commandArgs[index]!
    if (current === '--out' || current === '-o' || current === '--host' || current === '--port' || current === '--mode' || current === '--pptx') {
      index += 1
      continue
    }
    if (/^--(?:out|host|port|mode|pptx)=/.test(current) || current.startsWith('--pdf=') || current.startsWith('--mp4=')) continue
    if (current === '--pdf' || current === '--mp4') {
      if (commandArgs[index + 1] && !commandArgs[index + 1]!.startsWith('-')) index += 1
      continue
    }
    if (current.startsWith('-')) continue
    out.push(current)
  }
  return out
}

function printHelp(): void {
  process.stdout.write(`Vesp ${VERSION}\n\nUsage\n  vesp init [directory] [--force]          Create a TSX starter deck\n  vesp pro --starter [content.json]        Write clean-deck content starter\n  vesp pro [content.json] [-o deck.json]   Build a lint-clean deck from content only\n  vesp layouts [name]                      List the ten professional layouts\n  vesp blocks [name]                       List the twelve motion-native archetypes\n  vesp motion [topic]                      Show motion vocabulary, presets, or one effect\n  vesp check [deck] [--json]               Run deterministic design checks\n  vesp build [deck] [-o file.pptx]         Build PowerPoint (--mode native|hybrid|auto)\n  vesp preview [deck] [--port 4173]        Serve the browser deck\n  vesp export [deck] --pdf [file.pdf]      Export print-sized PDF\n  vesp export [deck] --mp4 [file.mp4]      Export the animated deck\n  vesp mcp                                 Start the stdio MCP server\n  vesp info                                Print the contract manifest\n`)
}

function printReport(report: LintReport): void {
  process.stdout.write(`\nVesp check: ${report.file}\n`)
  if (report.errors.length === 0 && report.warnings.length === 0) {
    process.stdout.write(`  ${report.summary.slides} slides pass. 0 errors, 0 warnings.\n\n`)
    return
  }
  for (const finding of [...report.errors, ...report.warnings]) {
    const label = finding.severity === 'error' ? 'error' : 'warn '
    process.stdout.write(`  ${label}  ${finding.file}  slide ${finding.slide}  ${finding.elementId}  ${finding.ruleId}\n`)
    process.stdout.write(`        ${finding.message}\n        fix: ${finding.fix}\n`)
  }
  process.stdout.write(`\n  ${summarizeFindings(report)}\n\n`)
}

async function inputFile(): Promise<string> {
  return resolveDeckFile(positional()[0] ?? 'deck.tsx')
}

async function checkCommand(): Promise<void> {
  const input = positional()[0] ?? 'deck.tsx'
  const report = await checkDeckFile(input)
  if (hasFlag('json')) process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  else printReport(report)
  if (report.summary.errors > 0) process.exitCode = 1
}

async function loadAndCheck(): Promise<{ file: string; loaded: Awaited<ReturnType<typeof loadDeck>>; report: LintReport } | null> {
  const file = await inputFile()
  const loaded = await loadDeck(file)
  const report = checkDeck(loaded.deck, loaded.file)
  if (report.summary.errors > 0) {
    printReport(report)
    process.exitCode = 1
    return null
  }
  if (report.summary.warnings > 0 && !hasFlag('quiet')) printReport(report)
  return { file, loaded, report }
}

function outputPath(extension: string): string {
  const input = positional()[0] ?? 'deck.tsx'
  const base = path.basename(input, path.extname(input)) || 'deck'
  return path.resolve(flagValue('out', '-o') ?? path.join('dist', `${base}.${extension}`))
}

async function initCommand(): Promise<void> {
  const target = path.resolve(positional()[0] ?? '.')
  const force = hasFlag('force')
  await fs.mkdir(target, { recursive: true })
  const files: Record<string, string> = {
    'deck.tsx': `import React from 'react'\nimport { Box, Deck, Slide, Text, THEMES } from '@veyra-labs/vesp'\n\nexport default (\n  <Deck title="A measured story" theme={THEMES.obsidian}>\n    <Slide id="opening" title="A measured story" backgroundColor="dominant" transition="zoom" duration={1400} direction="up" easing="out-expo">\n      <Text id="title" role="title" x={128} y={240} width={1120} height={320} fontSize={72} color="ink" motion={{ entrance: { effect: 'words', delay: 80, stagger: 80 } }}>\n        A measured story\n      </Text>\n      <Text id="subtitle" role="body" x={128} y={600} width={880} height={128} fontSize={28} color="muted" motion={{ entrance: { effect: 'rise', delay: 420 } }}>\n        One contract. Every surface. Zero surprises.\n      </Text>\n      <Box id="orbit" shape="ellipse" x={1360} y={304} width={320} height={320} fill="accent" background motion={{ ambient: { effect: 'float', period: 3600, amplitude: 18 } }} />\n    </Slide>\n  </Deck>\n)\n`,
    'package.json': `${JSON.stringify({
      name: path.basename(target).toLowerCase().replace(/[^a-z0-9-]/g, '-') || 'vesp-deck',
      private: true,
      type: 'module',
      scripts: { check: 'vesp check deck.tsx --json', build: 'vesp build deck.tsx', preview: 'vesp preview deck.tsx' },
      dependencies: { '@veyra-labs/vesp': '^0.1.0', react: '^19.3.1' },
    }, null, 2)}\n`,
    'tsconfig.json': `${JSON.stringify({
      compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler', jsx: 'react-jsx', jsxImportSource: 'react', strict: true, skipLibCheck: true },
      include: ['deck.tsx'],
    }, null, 2)}\n`,
    'AGENTS.md': `# Vesp deck contract\n\nRead the Vesp contract before editing. Use a 1920 × 1080 canvas, 8 px grid, 80 px safe margin, titles at least 44 pt, body copy at least 24 pt, at most 35 words per slide, at most 8 title words, and no em dashes. Use semantic OKLCH palette tokens and repeat morphId on adjacent slides. Set slide transition, duration, and slideMotion; give elements motion.entrance, motion.path, or motion.ambient. Use <Camera> for pan/zoom, <KineticText> with snappy or smooth springs, and <GlassCard> for frosted surfaces. For quiet, content-first decks, run vesp pro --starter and edit the JSON instead of placing elements by hand. Keep every build inside the slide timeline. Run vesp motion for presets and vesp check with JSON output before building. Use vesp build --mode native|hybrid|auto for the PowerPoint handoff.\n`,
  }
  const created: string[] = []
  const skipped: string[] = []
  for (const [name, content] of Object.entries(files)) {
    const destination = path.join(target, name)
    const exists = await fs.access(destination).then(() => true).catch(() => false)
    if (exists && !force) {
      skipped.push(name)
      continue
    }
    await fs.writeFile(destination, content, 'utf8')
    created.push(name)
  }
  process.stdout.write(`Vesp starter at ${target}\n`)
  if (created.length) process.stdout.write(`  Created: ${created.join(', ')}\n`)
  if (skipped.length) process.stdout.write(`  Kept existing: ${skipped.join(', ')} (use --force to replace)\n`)
  process.stdout.write(`  Next: npm install, vesp check deck.tsx --json, vesp preview deck.tsx\n`)
}

function motionCommand(): void {
  process.stdout.write(`${motionReference(positional()[0])}\n`)
}

function blocksCommand(): void {
  const name = positional()[0]
  if (name) {
    const block = ARCHETYPES.find((item) => item.id === name)
    if (!block) {
      process.stderr.write(`Unknown archetype "${name}". Available: ${ARCHETYPES.map((item) => item.id).join(', ')}\n`)
      process.exitCode = 1
      return
    }
    process.stdout.write(`${JSON.stringify(block, null, 2)}\n`)
    return
  }
  for (const block of ARCHETYPES) process.stdout.write(`  ${block.id.padEnd(24)} ${block.description}\n`)
  process.stdout.write(`\n  ${ARCHETYPES.length} archetypes. Use vesp_blocks through MCP for the slide data.\n`)
}

function layoutsCommand(): void {
  const name = positional()[0]
  if (name) {
    const layout = PRO_LAYOUTS.find((item) => item.id === name)
    if (!layout) {
      process.stderr.write(`Unknown layout "${name}". Available: ${PRO_LAYOUTS.map((item) => item.id).join(', ')}\n`)
      process.exitCode = 1
      return
    }
    process.stdout.write(`${JSON.stringify(layout, null, 2)}\n`)
    return
  }
  for (const layout of PRO_LAYOUTS) process.stdout.write(`  ${layout.id.padEnd(14)} ${layout.use}${layout.limit ? ` (${layout.limit})` : ''}\n`)
  process.stdout.write(`\n  ${PRO_LAYOUTS.length} clean layouts. Use vesp pro with a content JSON file.\n`)
}

async function proCommand(): Promise<void> {
  const starterPath = path.resolve(flagValue('out', '-o') ?? positional()[0] ?? 'presentation.content.json')
  if (hasFlag('starter')) {
    const exists = await fs.access(starterPath).then(() => true).catch(() => false)
    if (exists && !hasFlag('force')) throw new Error(`${starterPath} already exists. Use --force to replace it.`)
    await fs.mkdir(path.dirname(starterPath), { recursive: true })
    await fs.writeFile(starterPath, `${JSON.stringify(PRO_SAMPLE, null, 2)}\n`, 'utf8')
    process.stdout.write(`Wrote clean-deck content starter: ${starterPath}\n`)
    return
  }

  const input = path.resolve(positional()[0] ?? 'presentation.content.json')
  const raw = await fs.readFile(input, 'utf8')
  let options: unknown
  try {
    options = JSON.parse(raw)
  } catch (error) {
    throw new Error(`${input} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`)
  }
  const deck = proDeck(options as Parameters<typeof proDeck>[0])
  const output = path.resolve(flagValue('out', '-o') ?? path.join(path.dirname(input), 'deck.json'))
  await fs.mkdir(path.dirname(output), { recursive: true })
  await fs.writeFile(output, `${JSON.stringify(deck, null, 2)}\n`, 'utf8')
  const report = checkDeck(deck, output)
  if (report.errors.length > 0 || report.warnings.length > 0) printReport(report)
  process.stdout.write(`Built clean deck: ${output} (${deck.slides.length} slides, 0 errors, 0 warnings).\n`)

  const pptx = flagValue('pptx')
  if (pptx) {
    const rawMode = flagValue('mode') ?? 'auto'
    if (!isPptxMode(rawMode)) throw new Error(`Unknown PowerPoint mode "${rawMode}". Use --mode native, hybrid, or auto.`)
    const result = await buildPptx(deck, { directory: path.dirname(input), output: path.resolve(pptx), mode: rawMode })
    process.stdout.write(`Built ${result.output} (${result.bytes.toLocaleString()} bytes, ${deck.slides.length} slides, ${rawMode} mode).\n`)
  }
}

async function buildCommand(): Promise<void> {
  const input = await loadAndCheck()
  if (!input) return
  const output = outputPath('pptx')
  const rawMode = flagValue('mode') ?? 'native'
  if (!['native', 'hybrid', 'auto'].includes(rawMode)) {
    throw new Error(`Unknown PowerPoint mode "${rawMode}". Use --mode native, hybrid, or auto.`)
  }
  const mode = rawMode as 'native' | 'hybrid' | 'auto'
  const result = await buildPptx(input.loaded.deck, { directory: input.loaded.directory, output, mode })
  process.stdout.write(`Built ${result.output} (${result.bytes.toLocaleString()} bytes, ${input.loaded.deck.slides.length} slides, ${mode} mode).\n`)
}

async function previewCommand(): Promise<void> {
  const input = await loadAndCheck()
  if (!input) return
  const host = flagValue('host') ?? '0.0.0.0'
  const port = Number(flagValue('port') ?? process.env.PORT ?? 4173)
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error(`Invalid port "${port}".`)
  const preview = await startPreviewServer(input.loaded.deck, { directory: input.loaded.directory, host, port })
  process.stdout.write(`Vesp preview ready: ${preview.url} (${input.loaded.deck.slides.length} slides, 1920 × 1080).\n`)
  process.stdout.write('Press Ctrl+C to stop.\n')
  const shutdown = () => preview.server.close()
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}

function optionalFlagPath(flag: 'pdf' | 'mp4', extension: string): string | undefined {
  const index = commandArgs.indexOf(`--${flag}`)
  const equals = commandArgs.find((arg) => arg.startsWith(`--${flag}=`))
  if (equals) return equals.slice(`--${flag}=`.length)
  if (index < 0) return undefined
  const next = commandArgs[index + 1]
  if (next && !next.startsWith('-')) return next
  return outputPath(extension)
}

async function exportCommand(): Promise<void> {
  const pdf = optionalFlagPath('pdf', 'pdf')
  const mp4 = optionalFlagPath('mp4', 'mp4')
  if (Boolean(pdf) === Boolean(mp4)) throw new Error('Choose exactly one of --pdf or --mp4.')
  const input = await loadAndCheck()
  if (!input) return
  if (pdf) {
    const result = await exportDeckPdf(input.loaded.deck, input.loaded.directory, path.resolve(pdf))
    process.stdout.write(`Exported ${result.output} (${result.bytes.toLocaleString()} bytes).\n`)
  } else if (mp4) {
    const result = await exportDeckMp4(input.loaded.deck, input.loaded.directory, path.resolve(mp4))
    process.stdout.write(`Exported ${result.output} (${result.bytes.toLocaleString()} bytes, ${result.frames} frames).\n`)
  }
}

function infoCommand(): void {
  process.stdout.write(`${JSON.stringify({
    name: '@veyra-labs/vesp',
    version: VERSION,
    schema: 'vesp/v1',
    canvas: { width: 1920, height: 1080, ratio: '16:9', ppi: 144 },
    architecture: ['contract', 'archetypes', 'linter', 'mcp'],
    rules: { maxWordsPerSlide: 35, maxWordsPerTitle: 8, minBodyPt: 24, minTitlePt: 44, safeMarginPx: 80, gridPx: 8, emDash: 'forbidden' },
    morph: { namePrefix: '!!', transition: '<p159:morph option="byObject"/>', markup: 'mc:AlternateContent with p:fade fallback' },
    camera: { default: { x: 960, y: 540, zoom: 1, rotate: 0 }, units: 'authored canvas pixels' },
    kinetic: { modes: KINETIC_MODES, springs: Object.keys(SPRING_PRESETS) },
    pptx: { modes: ['native', 'hybrid', 'auto'], hybridFps: 60, hybridResolution: '1920x1080' },
    motion: {
      transitions: SLIDE_TRANSITIONS,
      entrances: ENTRANCE_EFFECTS,
      ambient: AMBIENT_EFFECTS,
      easings: MOTION_EASINGS,
      directions: MOTION_DIRECTIONS,
      durationMs: { min: MIN_SLIDE_DURATION, default: DEFAULT_SLIDE_DURATION, max: MAX_SLIDE_DURATION },
      presets: MOTION_PRESETS.map(({ id, use, transition, duration }) => ({ id, use, transition, duration })),
    },
    archetypes: ARCHETYPES,
    pro: {
      layouts: PRO_LAYOUTS,
      defaults: { theme: 'studio-light', glass: 'soft', motion: false },
      glassOptions: ['none', 'soft', 'blur'],
    },
  }, null, 2)}\n`)
}

async function main(): Promise<void> {
  switch (command) {
    case 'init': await initCommand(); return
    case 'pro': await proCommand(); return
    case 'layouts': layoutsCommand(); return
    case 'blocks': blocksCommand(); return
    case 'motion': motionCommand(); return
    case 'check': await checkCommand(); return
    case 'build': await buildCommand(); return
    case 'preview': await previewCommand(); return
    case 'export': await exportCommand(); return
    case 'mcp': startMcpServer(process.cwd()); return
    case 'info': infoCommand(); return
    case 'help': case '--help': case '-h': printHelp(); return
    case '--version': case 'version': process.stdout.write(`${VERSION}\n`); return
    default:
      process.stderr.write(`Unknown command "${command}". Run vesp --help.\n`)
      process.exitCode = 1
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error)
  process.stderr.write(`${message}\n`)
  process.exitCode = 1
})

export { pathToFileURL }
