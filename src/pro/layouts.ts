/**
 * Professional, text-first layouts. Authors supply content only; every box,
 * font size, and gap is derived on the 8 px grid inside the 80 px safe margin.
 * The builder validates the finished deck, so an overflowing or overlapping
 * slide can never be produced by accident.
 */
import { THEMES } from '../contract/themes.js'
import { GRID_SIZE, VESP_SCHEMA } from '../contract/types.js'
import type { BoxElement, DeckDefinition, ElementDefinition, SlideDefinition, TextElement, ThemeMode } from '../contract/types.js'
import { checkDeck } from '../linter/index.js'

export type ProLayout = 'cover' | 'agenda' | 'bullets' | 'two-column' | 'metrics' | 'timeline' | 'table' | 'quote' | 'statement' | 'closing'
export type ProGlass = 'none' | 'soft' | 'blur'
export const PRO_GLASS_OPTIONS: readonly ProGlass[] = ['none', 'soft', 'blur']

export interface ProSlideContent {
  layout: ProLayout
  eyebrow?: string
  title?: string
  subtitle?: string
  body?: string
  items?: string[]
  bullets?: string[]
  columns?: Array<{ label: string; body: string }>
  metrics?: Array<{ value: string; label: string }>
  quote?: string
  attribution?: string
  headers?: string[]
  rows?: string[][]
  author?: string
  note?: string
}

export interface ProDeckOptions {
  title: string
  subtitle?: string
  author?: string
  date?: string
  theme?: ThemeMode
  /** `soft` is a translucent editable panel; `blur` adds true glass in the browser and a clean native panel in PPTX. */
  glass?: ProGlass
  /** Gentle 400 ms fade on content. Off by default. */
  motion?: boolean
  slides: ProSlideContent[]
}

export interface ProLayoutSpec {
  id: ProLayout
  name: string
  use: string
  content: string[]
  limit?: string
}

export const PRO_LAYOUTS: readonly ProLayoutSpec[] = [
  { id: 'cover', name: 'Cover', use: 'A quiet opening with title, subtitle, and byline.', content: ['title', 'subtitle', 'author'] },
  { id: 'agenda', name: 'Agenda', use: 'Numbered list of sections with generous row panels.', content: ['title', 'items'], limit: 'up to 8 items' },
  { id: 'bullets', name: 'Bullets', use: 'Short proof points as clean stacked rows.', content: ['title', 'bullets'], limit: 'up to 8 bullets' },
  { id: 'two-column', name: 'Two column', use: 'Two labelled ideas side by side, no card chrome.', content: ['title', 'columns'], limit: 'exactly 2 columns' },
  { id: 'metrics', name: 'Metrics', use: 'Two to four large figures with small captions.', content: ['title', 'metrics'], limit: '2 to 4 metrics' },
  { id: 'timeline', name: 'Timeline', use: 'Evenly spaced milestones across one horizontal track.', content: ['title', 'items'], limit: '3 to 6 items' },
  { id: 'table', name: 'Table', use: 'Hairline comparison grid with aligned columns.', content: ['title', 'headers', 'rows'], limit: '2 to 5 columns, up to 8 rows' },
  { id: 'quote', name: 'Quote', use: 'One pull quote with a small attribution.', content: ['quote', 'attribution'] },
  { id: 'statement', name: 'Statement', use: 'One large claim and one supporting line.', content: ['title', 'body'] },
  { id: 'closing', name: 'Closing', use: 'A next step, proof line, and compact author rail.', content: ['title', 'body', 'author'] },
]

/** Copy/paste starter for `vesp pro --starter` and the example project. */
export const PRO_SAMPLE: ProDeckOptions = {
  title: 'A clear, professional deck',
  subtitle: 'Content first. Geometry handled.',
  author: 'VEYRA LABS',
  theme: 'studio-light',
  glass: 'soft',
  motion: false,
  slides: [
    { layout: 'cover', eyebrow: 'Quarterly review', title: 'A clear, professional deck', subtitle: 'Content first. Geometry handled.', author: 'VEYRA LABS' },
    { layout: 'agenda', title: 'Today', items: ['Context', 'What changed', 'Next steps'] },
    { layout: 'metrics', title: 'Signals', metrics: [{ value: '92%', label: 'On-time delivery' }, { value: '4.8', label: 'Average review score' }, { value: '18', label: 'Teams enabled' }] },
    { layout: 'two-column', title: 'Approach', columns: [{ label: 'Build', body: 'One content file becomes a clean, checked deck.' }, { label: 'Review', body: 'Geometry, type size, and word count stay inside the contract.' }] },
    { layout: 'timeline', title: 'Path', items: ['Discover', 'Design', 'Deliver'] },
    { layout: 'closing', title: 'Next step', body: 'Send the content file. Vesp handles the slides.', author: 'VEYRA LABS', note: 'Clean by default.' },
  ],
}

const LEFT = 128
const WIDTH = 1664
const BOTTOM = 944

const grid = (value: number): number => Math.max(GRID_SIZE, Math.ceil(value / GRID_SIZE) * GRID_SIZE)
const gridDown = (value: number): number => Math.max(GRID_SIZE, Math.floor(value / GRID_SIZE) * GRID_SIZE)

function textUnits(value: string): number {
  return Array.from(value).reduce((total, character) => {
    if (/\s/u.test(character)) return total + 0.3
    if (/\p{P}/u.test(character)) return total + 0.28
    return total + 0.54
  }, 0)
}

/** Mirrors the linter's estimate exactly, so a fitted box is always accepted. */
function textHeight(value: string, fontSize: number, width: number, lineSpacing = 1.08): number {
  const fontPx = fontSize * 2
  const lines = value.split(/\r?\n/u).reduce((total, line) => {
    return total + Math.max(1, Math.ceil((textUnits(line) * fontPx) / width))
  }, 0)
  return Math.ceil(lines * fontPx * lineSpacing)
}

interface Fitted {
  fontSize: number
  height: number
}

function fit(value: string, width: number, maxHeight: number, preferred: number, minimum: number): Fitted {
  for (let size = preferred; size >= minimum; size -= 2) {
    const height = textHeight(value, size, width)
    if (height <= maxHeight) return { fontSize: size, height: grid(height) }
  }
  return { fontSize: minimum, height: grid(textHeight(value, minimum, width)) }
}

interface TextOptions {
  id: string
  text: string
  x: number
  y: number
  width: number
  height: number
  fontSize: number
  role?: TextElement['role']
  color?: TextElement['color']
  align?: TextElement['align']
  valign?: TextElement['valign']
  italic?: boolean
  tabularNumbers?: boolean
  motion?: boolean
}

function makeText(options: TextOptions): TextElement {
  return {
    type: 'text',
    id: options.id,
    text: options.text,
    x: options.x,
    y: options.y,
    width: options.width,
    height: options.height,
    fontSize: options.fontSize,
    ...(options.role ? { role: options.role } : {}),
    color: options.color ?? 'ink',
    ...(options.align ? { align: options.align } : {}),
    ...(options.valign ? { valign: options.valign } : {}),
    ...(options.italic ? { italic: true } : {}),
    ...(options.tabularNumbers ? { tabularNumbers: true } : {}),
    ...(options.motion ? { motion: { entrance: { effect: 'fade', duration: 400 } } } : {}),
  }
}

interface PanelOptions {
  id: string
  x: number
  y: number
  width: number
  height: number
  glass: ProGlass
  accent?: boolean
}

function makePanel(options: PanelOptions): BoxElement {
  const soft = options.glass !== 'none'
  return {
    type: 'box',
    id: options.id,
    x: options.x,
    y: options.y,
    width: options.width,
    height: options.height,
    fill: options.accent ? 'accent' : soft ? 'secondary' : 'secondary',
    ...(soft ? { stroke: 'muted', lineWidth: 1 } : {}),
    ...(options.glass === 'blur' ? { glass: { blur: 12, opacity: 0.22, border: 1 } } : {}),
    ...(options.glass === 'soft' ? { opacity: 0.72 } : {}),
    background: true,
  }
}

interface Frame {
  elements: ElementDefinition[]
  top: number
}

function frame(id: string, slide: ProSlideContent, motion: boolean): Frame {
  const elements: ElementDefinition[] = []
  let y = 112
  if (slide.eyebrow) {
    elements.push(makeText({ id: `${id}-eyebrow`, text: slide.eyebrow.toUpperCase(), x: LEFT, y, width: WIDTH, height: 48, fontSize: 24, role: 'data-label', color: 'muted', motion }))
    y += 72
  }
  const title = slide.title ?? ''
  const fitted = fit(title, WIDTH, 232, 52, 44)
  elements.push(makeText({ id: `${id}-title`, text: title, x: LEFT, y, width: WIDTH, height: fitted.height, fontSize: fitted.fontSize, role: 'title', color: 'ink', motion }))
  const ruleY = y + fitted.height + 24
  elements.push({ type: 'box', id: `${id}-rule`, x: LEFT, y: ruleY, width: 96, height: 8, fill: 'accent', background: true })
  return { elements, top: ruleY + 56 }
}

function requireItems(value: string[] | undefined, label: string, minimum: number, maximum: number): string[] {
  const items = value ?? []
  if (items.length < minimum || items.length > maximum) {
    throw new Error(`"${label}" needs ${minimum === maximum ? `exactly ${minimum}` : `${minimum} to ${maximum}`} entries; received ${items.length}.`)
  }
  if (items.some((item) => typeof item !== 'string' || item.trim().length === 0)) {
    throw new Error(`"${label}" contains an empty entry. Every entry needs visible copy.`)
  }
  return items
}

function baseSlide(id: string, slide: ProSlideContent, elements: ElementDefinition[]): SlideDefinition {
  return {
    id,
    title: slide.title || slide.layout.replace('-', ' '),
    archetype: `pro-${slide.layout}`,
    backgroundColor: 'dominant',
    transition: 'fade',
    duration: 900,
    elements,
  }
}

function buildLayout(id: string, slide: ProSlideContent, options: ProDeckOptions): SlideDefinition {
  const motion = options.motion ?? false
  const glass = options.glass ?? 'soft'

  if (slide.layout === 'cover') {
    const elements: ElementDefinition[] = []
    let y = 144
    if (slide.eyebrow) {
      elements.push(makeText({ id: `${id}-eyebrow`, text: slide.eyebrow.toUpperCase(), x: LEFT, y, width: WIDTH, height: 48, fontSize: 24, role: 'data-label', color: 'muted', motion }))
      y += 80
    }
    const title = slide.title ?? options.title
    const titleFit = fit(title, WIDTH, 256, 72, 44)
    elements.push(makeText({ id: `${id}-title`, text: title, x: LEFT, y, width: WIDTH, height: titleFit.height, fontSize: titleFit.fontSize, role: 'title', color: 'ink', motion }))
    y += titleFit.height + 48
    if (slide.subtitle) {
      const subFit = fit(slide.subtitle, WIDTH, 128, 32, 24)
      elements.push(makeText({ id: `${id}-subtitle`, text: slide.subtitle, x: LEFT, y, width: WIDTH, height: subFit.height, fontSize: subFit.fontSize, role: 'body', color: 'muted', motion }))
      y += subFit.height
    }
    elements.push({ type: 'box', id: `${id}-rule`, x: LEFT, y: y + 40, width: 160, height: 8, fill: 'accent', background: true })
    const byline = slide.author ?? options.author ?? ''
    if (byline) {
      elements.push(makeText({ id: `${id}-byline`, text: byline, x: LEFT, y: 856, width: WIDTH, height: 48, fontSize: 24, role: 'data-label', color: 'muted', motion }))
    }
    return baseSlide(id, { ...slide, title }, elements)
  }

  if (slide.layout === 'quote') {
    const elements: ElementDefinition[] = []
    const quote = slide.quote ?? ''
    const fitted = fit(quote, WIDTH, BOTTOM - 208, 64, 24)
    if (slide.eyebrow) {
      elements.push(makeText({ id: `${id}-eyebrow`, text: slide.eyebrow.toUpperCase(), x: LEFT, y: 144, width: WIDTH, height: 48, fontSize: 24, role: 'data-label', color: 'muted', motion }))
    }
    elements.push(makeText({ id: `${id}-quote`, text: quote, x: LEFT, y: slide.eyebrow ? 240 : 192, width: WIDTH, height: fitted.height, fontSize: fitted.fontSize, role: 'quote', color: 'ink', italic: true, motion }))
    elements.push({ type: 'box', id: `${id}-rule`, x: LEFT, y: Math.min(BOTTOM - 128, (slide.eyebrow ? 240 : 192) + fitted.height + 40), width: 96, height: 8, fill: 'accent', background: true })
    if (slide.attribution) {
      elements.push(makeText({ id: `${id}-attribution`, text: slide.attribution.toUpperCase(), x: LEFT, y: BOTTOM - 48, width: WIDTH, height: 48, fontSize: 24, role: 'data-label', color: 'muted', motion }))
    }
    return baseSlide(id, { ...slide, title: quote.split(/\s+/u).slice(0, 6).join(' ') || 'Quote' }, elements)
  }

  const structure = frame(id, slide, motion)
  const elements = structure.elements
  const available = BOTTOM - structure.top
  const items = slide.items ?? slide.bullets

  if (slide.layout === 'agenda' || slide.layout === 'bullets') {
    const rows = requireItems(items, slide.layout === 'agenda' ? 'items' : 'bullets', 1, 8)
    const gap = 16
    const rowHeight = gridDown((available - (rows.length - 1) * gap) / rows.length)
    rows.forEach((row, index) => {
      const rowY = structure.top + index * (rowHeight + gap)
      elements.push(makePanel({ id: `${id}-panel-${index + 1}`, x: LEFT, y: rowY, width: WIDTH, height: rowHeight, glass }))
      if (slide.layout === 'agenda') {
        elements.push(makeText({ id: `${id}-index-${index + 1}`, text: String(index + 1).padStart(2, '0'), x: LEFT + 40, y: rowY, width: 72, height: rowHeight, fontSize: 24, role: 'data-label', color: 'accent', valign: 'middle', motion }))
      }
      const bodyX = slide.layout === 'agenda' ? LEFT + 144 : LEFT + 40
      const bodyWidth = WIDTH - (bodyX - LEFT) - 40
      const fitted = fit(row, bodyWidth, rowHeight - 32, 32, 24)
      elements.push(makeText({ id: `${id}-row-${index + 1}`, text: row, x: bodyX, y: rowY, width: bodyWidth, height: rowHeight, fontSize: fitted.fontSize, role: 'body', color: 'ink', valign: 'middle', motion }))
    })
    return baseSlide(id, slide, elements)
  }

  if (slide.layout === 'two-column') {
    const columns = slide.columns ?? []
    if (columns.length !== 2) throw new Error(`"columns" needs exactly 2 entries; received ${columns.length}.`)
    const gap = 32
    const columnWidth = grid((WIDTH - gap) / 2)
    columns.forEach((column, index) => {
      const x = LEFT + index * (columnWidth + gap)
      elements.push(makePanel({ id: `${id}-panel-${index + 1}`, x, y: structure.top, width: columnWidth, height: available, glass }))
      elements.push(makeText({ id: `${id}-label-${index + 1}`, text: column.label, x: x + 40, y: structure.top + 32, width: columnWidth - 80, height: 48, fontSize: 24, role: 'data-label', color: 'accent', motion }))
      const fitted = fit(column.body, columnWidth - 80, available - 128, 28, 24)
      elements.push(makeText({ id: `${id}-body-${index + 1}`, text: column.body, x: x + 40, y: structure.top + 96, width: columnWidth - 80, height: fitted.height, fontSize: fitted.fontSize, role: 'body', color: 'ink', motion }))
    })
    return baseSlide(id, slide, elements)
  }

  if (slide.layout === 'metrics') {
    const metrics = slide.metrics ?? []
    if (metrics.length < 2 || metrics.length > 4) throw new Error(`"metrics" needs 2 to 4 entries; received ${metrics.length}.`)
    const gap = 24
    const columnWidth = grid((WIDTH - gap * (metrics.length - 1)) / metrics.length)
    metrics.forEach((metric, index) => {
      const x = LEFT + index * (columnWidth + gap)
      elements.push(makePanel({ id: `${id}-panel-${index + 1}`, x, y: structure.top, width: columnWidth, height: available, glass }))
      const valueFit = fit(metric.value, columnWidth - 64, 144, 56, 44)
      elements.push(makeText({ id: `${id}-value-${index + 1}`, text: metric.value, x: x + 32, y: structure.top + 48, width: columnWidth - 64, height: valueFit.height, fontSize: valueFit.fontSize, role: 'data-label', color: 'accent', tabularNumbers: true, motion }))
      const labelFit = fit(metric.label, columnWidth - 64, available - 224, 26, 24)
      elements.push(makeText({ id: `${id}-label-${index + 1}`, text: metric.label, x: x + 32, y: structure.top + 208, width: columnWidth - 64, height: labelFit.height, fontSize: labelFit.fontSize, role: 'body', color: 'muted', motion }))
    })
    return baseSlide(id, slide, elements)
  }

  if (slide.layout === 'timeline') {
    const steps = requireItems(items, 'items', 3, 6)
    const gap = 16
    const columnWidth = grid((WIDTH - gap * (steps.length - 1)) / steps.length)
    steps.forEach((step, index) => {
      const x = LEFT + index * (columnWidth + gap)
      elements.push(makePanel({ id: `${id}-panel-${index + 1}`, x, y: structure.top, width: columnWidth, height: available, glass }))
      elements.push(makeText({ id: `${id}-step-${index + 1}`, text: String(index + 1).padStart(2, '0'), x: x + 32, y: structure.top + 32, width: columnWidth - 64, height: 48, fontSize: 24, role: 'data-label', color: 'accent', motion }))
      const fitted = fit(step, columnWidth - 64, available - 120, 28, 24)
      elements.push(makeText({ id: `${id}-label-${index + 1}`, text: step, x: x + 32, y: structure.top + 104, width: columnWidth - 64, height: fitted.height, fontSize: fitted.fontSize, role: 'body', color: 'ink', motion }))
    })
    return baseSlide(id, slide, elements)
  }

  if (slide.layout === 'table') {
    const headers = slide.headers ?? []
    const rows = slide.rows ?? []
    if (headers.length < 2 || headers.length > 5) throw new Error(`"headers" needs 2 to 5 entries; received ${headers.length}.`)
    if (rows.length < 1 || rows.length > 8) throw new Error(`"rows" needs 1 to 8 entries; received ${rows.length}.`)
    if (rows.some((row) => row.length !== headers.length)) throw new Error('Every "rows" entry must have the same number of cells as "headers".')
    const headerHeight = 56
    const rowHeight = gridDown((available - headerHeight) / rows.length)
    const columnWidth = grid(WIDTH / headers.length)
    headers.forEach((header, column) => {
      const x = LEFT + column * columnWidth
      const fitted = fit(header, columnWidth - 32, headerHeight, 24, 24)
      elements.push(makeText({ id: `${id}-header-${column + 1}`, text: header.toUpperCase(), x: x + 16, y: structure.top, width: columnWidth - 32, height: headerHeight, fontSize: fitted.fontSize, role: 'data-label', color: 'accent', valign: 'middle', motion }))
    })
    rows.forEach((row, rowIndex) => {
      const rowY = structure.top + headerHeight + rowIndex * rowHeight
      elements.push({ type: 'box', id: `${id}-divider-${rowIndex + 1}`, x: LEFT, y: rowY, width: WIDTH, height: 8, fill: 'secondary', background: true })
      row.forEach((cell, column) => {
        const x = LEFT + column * columnWidth
        const fitted = fit(cell, columnWidth - 32, rowHeight - 8, 26, 24)
        elements.push(makeText({ id: `${id}-cell-${rowIndex + 1}-${column + 1}`, text: cell, x: x + 16, y: rowY + 8, width: columnWidth - 32, height: rowHeight - 8, fontSize: fitted.fontSize, role: 'body', color: 'ink', valign: 'middle', motion }))
      })
    })
    return baseSlide(id, slide, elements)
  }

  if (slide.layout === 'statement') {
    const statement = slide.title ?? ''
    const fitted = fit(statement, WIDTH, available - 120, 64, 44)
    elements.push(makeText({ id: `${id}-statement`, text: statement, x: LEFT, y: structure.top + 32, width: WIDTH, height: fitted.height, fontSize: fitted.fontSize, role: 'title', color: 'ink', motion }))
    if (slide.body) {
      const bodyFit = fit(slide.body, WIDTH, available - fitted.height - 96, 30, 24)
      elements.push(makeText({ id: `${id}-support`, text: slide.body, x: LEFT, y: structure.top + 64 + fitted.height, width: WIDTH, height: bodyFit.height, fontSize: bodyFit.fontSize, role: 'body', color: 'muted', motion }))
    }
    return baseSlide(id, slide, elements)
  }

  if (slide.layout === 'closing') {
    if (slide.body) {
      const fitted = fit(slide.body, WIDTH, available - 160, 32, 24)
      elements.push(makeText({ id: `${id}-body`, text: slide.body, x: LEFT, y: structure.top + 32, width: WIDTH, height: fitted.height, fontSize: fitted.fontSize, role: 'body', color: 'muted', motion }))
    }
    const byline = slide.author ?? options.author ?? ''
    if (byline) {
      elements.push(makeText({ id: `${id}-byline`, text: byline, x: LEFT, y: BOTTOM - 96, width: WIDTH, height: 48, fontSize: 24, role: 'data-label', color: 'ink', motion }))
    }
    if (slide.note) {
      elements.push(makeText({ id: `${id}-note`, text: slide.note, x: LEFT, y: BOTTOM - 48, width: WIDTH, height: 48, fontSize: 24, role: 'data-label', color: 'muted', motion }))
    }
    return baseSlide(id, slide, elements)
  }

  throw new Error(`Unknown pro layout "${slide.layout}". Run "vesp layouts" for the catalog.`)
}

/** Build a lint-clean deck from content alone. Throws with actionable copy if content cannot fit. */
export function proDeck(options: ProDeckOptions): DeckDefinition {
  if (!options || typeof options !== 'object') throw new Error('A pro deck needs a JSON object with a title and slides.')
  if (typeof options.title !== 'string' || !options.title.trim()) throw new Error('A pro deck needs a title.')
  if (options.theme !== undefined && !THEMES[options.theme]) throw new Error(`Unknown theme "${String(options.theme)}". Use obsidian, warm-paper, or studio-light.`)
  if (options.glass !== undefined && !PRO_GLASS_OPTIONS.includes(options.glass)) throw new Error(`Unknown glass option "${String(options.glass)}". Use none, soft, or blur.`)
  if (options.motion !== undefined && typeof options.motion !== 'boolean') throw new Error('The pro deck "motion" option must be true or false.')
  if (!Array.isArray(options.slides) || options.slides.length === 0) throw new Error('A pro deck needs at least one slide.')
  const known = new Set<string>(PRO_LAYOUTS.map((layout) => layout.id))
  const slides = options.slides.map((slide, index) => {
    if (!known.has(slide.layout)) throw new Error(`Slide ${index + 1} uses unknown layout "${slide.layout}". Run "vesp layouts" for the catalog.`)
    return buildLayout(`slide-${String(index + 1).padStart(2, '0')}`, slide, options)
  })
  const deck: DeckDefinition = {
    schema: VESP_SCHEMA,
    title: options.title,
    ...(options.author ? { author: options.author } : {}),
    theme: structuredClone(THEMES[options.theme ?? 'studio-light']),
    slides,
    metadata: { generator: 'vesp/pro', glass: options.glass ?? 'soft', motion: options.motion ?? false },
  }
  const report = checkDeck(deck, 'pro-deck')
  const findings = [...report.errors, ...report.warnings]
  if (findings.length > 0) {
    const detail = findings.map((finding) => `slide ${finding.slide}: ${finding.message} (${finding.fix})`).join('\n')
    throw new Error(`The pro deck did not pass the design contract. Shorten the flagged copy:\n${detail}`)
  }
  return deck
}
