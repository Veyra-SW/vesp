import { THEMES } from '../contract/themes.js'
import type { DeckDefinition, ThemeMode } from '../contract/types.js'
import { createArchetype } from './index.js'

export interface ScaffoldOptions {
  title?: string
  brief?: string
  author?: string
  theme?: ThemeMode
}

function coverTitle(value: string): string {
  return value
    .replace(/\s*—\s*/g, ': ')
    .trim()
    .split(/\s+/)
    .slice(0, 8)
    .join(' ')
}

export function createScaffoldDeck(options: ScaffoldOptions = {}): DeckDefinition {
  const deckTitle = (options.title?.trim() || 'Veyra: Deterministic Design Engines').replace(/\s*—\s*/g, ': ')
  const cover = createArchetype('cover-editorial', {
    id: '01-cover',
    title: coverTitle(deckTitle),
    body: 'One contract, from the first frame to the final export.',
    author: options.author ?? 'VEYRA LABS',
    transition: 'none',
    duration: 1500,
    easing: 'out-expo',
  })
  const zoom = createArchetype('morph-zoom-reveal', {
    id: '02-reveal',
    title: 'One object. New scale.',
    body: 'A shared identity turns a hard cut into a deliberate reveal.',
    morphId: 'hero-object',
    transition: 'zoom',
    duration: 1400,
    direction: 'right',
  })
  const dock = createArchetype('morph-zoom-reveal', {
    id: '03-dock',
    state: 'dock',
    title: 'The same object, closer',
    body: 'Scale changes. Identity stays legible.',
    morphId: 'hero-object',
    transition: 'morph',
    duration: 1400,
    direction: 'left',
  })
  const kpis = createArchetype('bento-kpi-grid', {
    id: '04-signals',
    title: 'Proof, in four signals',
    transition: 'rise',
    duration: 1300,
    easing: 'out-quint',
  })
  const device = createArchetype('split-device-showcase', {
    id: '05-product',
    title: 'A stage for product truth',
    transition: 'wipe',
    duration: 1600,
    direction: 'right',
  })
  const timeline = createArchetype('timeline-glide', {
    id: '06-timeline',
    title: 'The route from brief to deck',
    morphPrefix: 'journey',
    transition: 'morph',
    duration: 1700,
    direction: 'right',
  })
  const glide = createArchetype('timeline-glide', {
    id: '07-glide',
    title: 'The path holds together',
    body: 'Each step carries its place into the next frame.',
    milestones: ['Specify', 'Compose', 'Validate', 'Deliver'],
    morphPrefix: 'journey',
    transition: 'morph',
    duration: 1700,
    direction: 'right',
  })
  const comparison = createArchetype('comparison-matrix', {
    id: '08-contrast',
    title: 'One engine. Two outcomes.',
    transition: 'curtain',
    duration: 1500,
    direction: 'right',
  })
  const quote = createArchetype('quote-monument', {
    id: '09-principle',
    title: 'A promise worth keeping',
    quote: 'A deck should travel from intent to impact.',
    author: 'VEYRA / DESIGN PRINCIPLE',
    transition: 'fade',
    duration: 2000,
    easing: 'out-quint',
  })
  const closing = createArchetype('closing-lockup', {
    id: '10-close',
    title: 'Make the first frame count',
    body: 'The contract keeps every output on brief.',
    author: options.author ?? 'VEYRA LABS',
    transition: 'reveal',
    duration: 1600,
    direction: 'up',
  })

  return {
    schema: 'vesp/v1',
    title: deckTitle,
    author: options.author ?? 'Veyra Labs',
    theme: structuredClone(THEMES[options.theme ?? 'obsidian']),
    slides: [cover, zoom, dock, kpis, device, timeline, glide, comparison, quote, closing],
    ...(options.brief ? { metadata: { brief: options.brief } } : {}),
  }
}
