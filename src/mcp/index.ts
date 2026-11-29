import fs from 'node:fs/promises'
import path from 'node:path'
import readline from 'node:readline'
import { ARCHETYPES, createArchetype, listArchetypes } from '../archetypes/index.js'
import { createScaffoldDeck } from '../archetypes/scaffold.js'
import { checkDeck, checkDeckFile } from '../linter/index.js'
import { motionReference } from '../contract/motion.js'
import type { ThemeMode } from '../contract/types.js'

export const VESP_QUICK = `Vesp quick contract
• TSX/JSON deck; 1920×1080 canvas, 16:9. Coordinates and sizes use px; fontSize uses pt.
• Safe margin 80px; geometry on an 8px grid; no foreground overlap.
• Per slide: <=35 visible words, title <=8 words, no em dash. Body >=24pt; titles >=44pt. Data labels and code do not count toward density.
• Palette: one OKLCH theme (obsidian, warm-paper, studio-light), 60/30/10 dominant/secondary/accent. Use semantic color tokens.
• Use Deck > Slide > Text/Box/Shape/Image. Give elements stable ids. Repeat morphId on matching objects on adjacent slides; PowerPoint names become !!<morphId>.
• Motion: slide transition, duration, slideMotion{direction,easing}; element motion{entrance,emphasis,exit,path,ambient,byParagraph}. Every effect takes start{on-click,with-previous,after-previous} and trigger{elementId}; omitted start defaults to after-previous in PPTX. PPTX gets native Animation Pane effects. Use vesp_motion for presets. Keep builds inside the slide timeline.
• Start with vesp_blocks; scaffold 10 motion-ready slides with vesp_scaffold_deck; run vesp_check; build PPTX; preview in browser.
• Blocks: cover-editorial, morph-zoom-reveal, bento-kpi-grid, split-device-showcase, timeline-glide, comparison-matrix, quote-monument, closing-lockup, cinematic-zoom, kinetic-statement, parallax-orbit, build-sequence.`

export const MCP_TOOLS = [
  {
    name: 'vesp_quick',
    description: 'A compact Vesp contract for scaffolding an agency-grade 10-slide deck.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'vesp_blocks',
    description: 'List the twelve motion-native slide archetypes or inspect one template.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string', description: 'Optional archetype id.' } },
    },
  },
  {
    name: 'vesp_motion',
    description: 'Return the motion vocabulary, a named preset, or details for one effect, easing, direction, or start mode.',
    inputSchema: {
      type: 'object',
      properties: { topic: { type: 'string', description: 'Optional preset, transition, entrance, emphasis, exit, ambient effect, start mode, easing, or direction.' } },
    },
  },
  {
    name: 'vesp_scaffold_deck',
    description: 'Write a complete ten-slide JSON deck with paired Morph IDs and the Vesp contract.',
    inputSchema: {
      type: 'object',
      properties: {
        root: { type: 'string', description: 'Project root; defaults to the current directory.' },
        file: { type: 'string', description: 'Relative output file; defaults to deck.json.' },
        title: { type: 'string', description: 'Deck title.' },
        brief: { type: 'string', description: 'Brief recorded in deck metadata.' },
        author: { type: 'string', description: 'Author credit.' },
        theme: { type: 'string', enum: ['obsidian', 'warm-paper', 'studio-light'] },
        force: { type: 'boolean', description: 'Replace the output file if it already exists.' },
      },
    },
  },
  {
    name: 'vesp_check',
    description: 'Run the deterministic slide design linter and return file, slide, element, and copy-ready fixes.',
    inputSchema: {
      type: 'object',
      properties: {
        root: { type: 'string', description: 'Project root; defaults to the current directory.' },
        file: { type: 'string', description: 'Deck file or directory; defaults to deck.tsx.' },
      },
    },
  },
]

export function quickReferenceLength(): number {
  return VESP_QUICK.length
}

function resultText(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2)
}

function projectFile(rootValue: unknown, fileValue: unknown): { root: string; file: string } {
  const root = path.resolve(typeof rootValue === 'string' && rootValue.trim() ? rootValue : process.cwd())
  const file = typeof fileValue === 'string' && fileValue.trim() ? fileValue : 'deck.json'
  const target = path.resolve(root, file)
  const relative = path.relative(root, target)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error('Output file must stay inside the selected project root.')
  }
  return { root, file: target }
}

async function callTool(name: string, args: Record<string, unknown>, defaultRoot: string): Promise<{ value: unknown; isError?: boolean }> {
  switch (name) {
    case 'vesp_quick':
      return { value: VESP_QUICK }

    case 'vesp_blocks': {
      if (typeof args.name === 'string' && args.name.trim()) {
        const spec = ARCHETYPES.find((item) => item.id === args.name)
        if (!spec) return { value: `Unknown archetype "${args.name}". Available: ${ARCHETYPES.map((item) => item.id).join(', ')}`, isError: true }
        const slide = createArchetype(spec.id)
        return { value: { ...spec, slide } }
      }
      return { value: listArchetypes() }
    }

    case 'vesp_motion':
      return { value: motionReference(typeof args.topic === 'string' ? args.topic : undefined) }

    case 'vesp_scaffold_deck': {
      const root = path.resolve(typeof args.root === 'string' ? args.root : defaultRoot)
      const targetInfo = projectFile(root, args.file)
      if (await fs.access(targetInfo.file).then(() => true).catch(() => false) && !args.force) {
        return { value: `File already exists: ${targetInfo.file}. Pass force: true to replace it.`, isError: true }
      }
      const theme = args.theme === 'warm-paper' || args.theme === 'studio-light' || args.theme === 'obsidian'
        ? args.theme as ThemeMode
        : 'obsidian'
      const deck = createScaffoldDeck({
        title: typeof args.title === 'string' ? args.title : undefined,
        brief: typeof args.brief === 'string' ? args.brief : undefined,
        author: typeof args.author === 'string' ? args.author : undefined,
        theme,
      })
      const report = checkDeck(deck, targetInfo.file)
      if (!report.ok || report.summary.warnings > 0) {
        return { value: { created: false, report }, isError: true }
      }
      await fs.mkdir(path.dirname(targetInfo.file), { recursive: true })
      await fs.writeFile(targetInfo.file, `${JSON.stringify(deck, null, 2)}\n`, 'utf8')
      return { value: { created: true, file: targetInfo.file, slides: deck.slides.length, report } }
    }

    case 'vesp_check': {
      const root = path.resolve(typeof args.root === 'string' ? args.root : defaultRoot)
      const file = typeof args.file === 'string' ? args.file : root
      const report = await checkDeckFile(path.isAbsolute(file) ? file : path.resolve(root, file))
      return { value: report, isError: !report.ok || report.summary.warnings > 0 }
    }

    default:
      return { value: `Unknown tool "${name}".`, isError: true }
  }
}

interface JsonRpcRequest {
  jsonrpc: '2.0'
  id?: number | string | null
  method: string
  params?: Record<string, unknown>
}

export function startMcpServer(root = process.cwd()): { close: () => void } {
  const lines = readline.createInterface({ input: process.stdin, terminal: false })
  const send = (message: unknown) => process.stdout.write(`${JSON.stringify(message)}\n`)
  const respond = (id: number | string | null | undefined, result: unknown) => {
    if (id === undefined || id === null) return
    send({ jsonrpc: '2.0', id, result })
  }

  lines.on('line', (line) => {
    const input = line.trim()
    if (!input) return
    let request: JsonRpcRequest
    try {
      request = JSON.parse(input) as JsonRpcRequest
    } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })
      return
    }

    if (request.method === 'initialize') {
      respond(request.id, {
        protocolVersion: '2024-11-05',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'vesp', version: '0.1.0' },
      })
      return
    }
    if (request.method === 'notifications/initialized') return
    if (request.method === 'ping') {
      respond(request.id, {})
      return
    }
    if (request.method === 'tools/list') {
      respond(request.id, { tools: MCP_TOOLS })
      return
    }
    if (request.method === 'tools/call') {
      const name = String(request.params?.name ?? '')
      const args = (request.params?.arguments ?? {}) as Record<string, unknown>
      void callTool(name, args, root)
        .then(({ value, isError }) => respond(request.id, { content: [{ type: 'text', text: resultText(value) }], ...(isError ? { isError: true } : {}) }))
        .catch((error) => {
          const message = error instanceof Error ? error.message : String(error)
          respond(request.id, { content: [{ type: 'text', text: message }], isError: true })
        })
      return
    }
    if (request.id !== undefined) {
      send({ jsonrpc: '2.0', id: request.id, error: { code: -32601, message: `Method not found: ${request.method}` } })
    }
  })

  return { close: () => lines.close() }
}
