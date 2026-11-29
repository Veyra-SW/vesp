import type { ElementDefinition, SlideDefinition, TextElement, ThemeMode } from '../contract/types.js'
import type { AmbientEffect, EntranceEffect, MotionDirection, MotionEasing, MotionEntrance, MotionKeyframe, SlideTransition } from '../contract/motion.js'

export interface ArchetypeSpec {
  id: string
  name: string
  description: string
  composition: string
  morphable: boolean
  transition: SlideTransition
  duration: number
}

export interface ArchetypeOptions {
  id?: string
  title?: string
  eyebrow?: string
  body?: string
  author?: string
  state?: 'zoom' | 'dock' | 'early' | 'late'
  morphId?: string
  morphPrefix?: string
  milestones?: string[]
  metrics?: Array<{ value: string; label: string }>
  quote?: string
  leftLabel?: string
  rightLabel?: string
  transition?: SlideTransition
  duration?: number
  direction?: MotionDirection
  easing?: MotionEasing
}

export const ARCHETYPES: ArchetypeSpec[] = [
  {
    id: 'cover-editorial', name: 'Cover editorial', morphable: false, transition: 'none', duration: 1400,
    description: 'Asymmetric monumental display title with a minimal metadata rail.',
    composition: 'One oversized left title, a single line of context, and a quiet right-side visual rail.',
  },
  {
    id: 'morph-zoom-reveal', name: 'Morph zoom reveal', morphable: true, transition: 'zoom', duration: 1300,
    description: 'A hero visual enlarges, then docks to the left rail on the next slide.',
    composition: 'Keep the same morphId on the zoom and dock states; let the object carry the cut.',
  },
  {
    id: 'bento-kpi-grid', name: 'Bento KPI grid', morphable: false, transition: 'rise', duration: 1200,
    description: 'A 1 px bordered asymmetric metric grid with oversized tabular figures.',
    composition: 'One monumental lead metric, two supporting signals, hairline borders, generous space.',
  },
  {
    id: 'split-device-showcase', name: 'Split device showcase', morphable: false, transition: 'wipe', duration: 1500,
    description: 'A layered, angled product frame on one side and three tight bullets on the other.',
    composition: 'Stage the product at left; align three short proof points in a calm right rail.',
  },
  {
    id: 'timeline-glide', name: 'Timeline glide', morphable: true, transition: 'push', duration: 1600,
    description: 'A horizontal milestone track whose shared markers glide between adjacent slides.',
    composition: 'Reuse a track morphId and one stable morphId per milestone on every timeline state.',
  },
  {
    id: 'comparison-matrix', name: 'Comparison matrix', morphable: false, transition: 'curtain', duration: 1400,
    description: 'A high-contrast two-column contrast table with a quiet row rhythm.',
    composition: 'Two clear columns, short evidence-led rows, and no ornamental card chrome.',
  },
  {
    id: 'quote-monument', name: 'Quote monument', morphable: false, transition: 'fade', duration: 1900,
    description: 'A full-bleed editorial pull quote on obsidian or warm paper.',
    composition: 'Give one sentence the entire field, then set a small, precise attribution.',
  },
  {
    id: 'closing-lockup', name: 'Closing lockup', morphable: false, transition: 'reveal', duration: 1500,
    description: 'A clean call to action with a Veyra or author credit lockup.',
    composition: 'One clear next step, one proof line, one compact author signature.',
  },
  {
    id: 'cinematic-zoom', name: 'Cinematic zoom', morphable: false, transition: 'zoom', duration: 1600,
    description: 'A monumental figure and a floating hero object staged like a film title.',
    composition: 'Set the figure left, float a large shared object right, and build the title in words.',
  },
  {
    id: 'kinetic-statement', name: 'Kinetic statement', morphable: false, transition: 'curtain', duration: 1800,
    description: 'A short statement assembled word by word with a delayed accent rule.',
    composition: 'One large sentence, generous negative space, and a single underline that lands last.',
  },
  {
    id: 'parallax-orbit', name: 'Parallax orbit', morphable: false, transition: 'depth', duration: 1500,
    description: 'Concentric orbiting rings that drift at different speeds for depth.',
    composition: 'Keep the copy left and let three nested rings create motion on the right.',
  },
  {
    id: 'build-sequence', name: 'Build sequence', morphable: false, transition: 'push', duration: 1500,
    description: 'A three-step vertical build with staggered markers and a travelling rail.',
    composition: 'One rail, three numbered markers, three short proof lines that arrive in order.',
  },
]

const PALETTES: Record<ThemeMode, { dominant: string; secondary: string; accent: string; ink: string; muted: string }> = {
  obsidian: { dominant: 'dominant', secondary: 'secondary', accent: 'accent', ink: 'ink', muted: 'muted' },
  'warm-paper': { dominant: 'dominant', secondary: 'secondary', accent: 'accent', ink: 'ink', muted: 'muted' },
  'studio-light': { dominant: 'dominant', secondary: 'secondary', accent: 'accent', ink: 'ink', muted: 'muted' },
}

function entrance(effect: EntranceEffect, delay: number, extra: Partial<MotionEntrance> = {}) {
  return { entrance: { effect, delay, ...extra } }
}

function ambient(effect: AmbientEffect, period: number, amplitude?: number) {
  return { ambient: { effect, period, ...(amplitude === undefined ? {} : { amplitude }) } }
}

function path(keyframes: MotionKeyframe[], period?: number) {
  return { path: { keyframes, repeat: true, ...(period === undefined ? {} : { period }) } }
}

function text(
  id: string,
  value: string,
  x: number,
  y: number,
  width: number,
  height: number,
  fontSize: number,
  role: TextElement['role'] = 'body',
  color: string = 'ink',
  extra: Partial<TextElement> = {},
): TextElement {
  return {
    type: 'text', id, text: value, x, y, width, height, fontSize, role, color,
    fontFace: 'Inter',
    fontWeight: role === 'title' || role === 'quote' ? 600 : 450,
    valign: 'middle', fit: 'shrink',
    ...extra,
  }
}

function box(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  shape: 'rect' | 'roundRect' | 'ellipse' = 'rect',
  extra: Partial<ElementDefinition> = {},
): ElementDefinition {
  return { type: 'box', id, x, y, width, height, fill, shape, background: true, ...extra } as ElementDefinition
}

function slide(
  id: string,
  title: string,
  archetype: string,
  elements: ElementDefinition[],
  backgroundColor = 'dominant',
  options: { transition?: SlideTransition; duration?: number; direction?: MotionDirection; easing?: MotionEasing } = {},
): SlideDefinition {
  const slideMotion = options.direction || options.easing
    ? { ...(options.direction ? { direction: options.direction } : {}), ...(options.easing ? { easing: options.easing } : {}) }
    : undefined
  return {
    id, title, archetype, backgroundColor, elements,
    ...(options.transition ? { transition: options.transition } : {}),
    ...(options.duration ? { duration: options.duration } : {}),
    ...(slideMotion ? { slideMotion } : {}),
  }
}

export function createArchetype(id: string, options: ArchetypeOptions = {}): SlideDefinition {
  const spec = ARCHETYPES.find((item) => item.id === id)
  if (!spec) throw new Error(`Unknown archetype "${id}". Available: ${ARCHETYPES.map((item) => item.id).join(', ')}`)
  const slideId = options.id ?? id
  const title = options.title
  const theme = PALETTES.obsidian
  const motion = {
    transition: options.transition ?? spec.transition,
    duration: options.duration ?? spec.duration,
    direction: options.direction,
    easing: options.easing,
  }

  switch (id) {
    case 'cover-editorial': {
      const headline = title ?? 'A story built to move'
      return slide(slideId, headline, id, [
        text('cover-meta', options.eyebrow ?? 'FIELD NOTES / 2026', 128, 128, 560, 56, 24, 'data-label', 'muted', { motion: entrance('fade', 40) }),
        text('cover-title', headline, 128, 240, 1040, 352, 64, 'title', 'ink', { valign: 'top', lineSpacing: 0.92, motion: entrance('words', 120, { stagger: 90, duration: 720 }) }),
        text('cover-body', options.body ?? 'One clear promise, carried from first frame to final handoff.', 128, 632, 848, 200, 30, 'body', 'muted', { motion: entrance('rise', 420) }),
        box('cover-orbit', 1360, 224, 320, 320, theme.accent, 'ellipse', { motion: ambient('float', 3600, 18) }),
        text('cover-rail', `${options.author ?? 'VEYRA LABS'}\nDESIGN SYSTEMS`, 1328, 736, 352, 112, 24, 'data-label', 'muted', { valign: 'top', motion: entrance('wipe', 620) }),
      ], 'dominant', motion)
    }
    case 'morph-zoom-reveal': {
      const state = options.state ?? 'zoom'
      const morph = options.morphId ? { morphId: options.morphId } : {}
      const transition = options.transition ?? (state === 'dock' ? 'morph' : 'zoom')
      if (state === 'dock') {
        const headline = title ?? 'The same object, closer'
        return slide(slideId, headline, id, [
          text('reveal-title', headline, 512, 144, 1280, 144, 48, 'title', 'ink', { motion: entrance('rise', 80) }),
          text('reveal-copy', options.body ?? 'Identity persists while scale and context change.', 512, 336, 960, 152, 30, 'body', 'muted', { motion: entrance('fade', 260) }),
          box('hero-visual', 128, 360, 256, 256, theme.accent, 'ellipse', { ...morph, motion: ambient('pulse', 3200, 18) }),
          text('reveal-label', options.eyebrow ?? 'SHARED OBJECT / DOCKED', 512, 536, 720, 64, 24, 'data-label', 'muted', { motion: entrance('fade', 420) }),
        ], 'dominant', { ...motion, transition })
      }
      const headline = title ?? 'One object. New scale.'
      return slide(slideId, headline, id, [
        text('reveal-title', headline, 128, 128, 880, 224, 48, 'title', 'ink', { motion: entrance('words', 100, { stagger: 80 }) }),
        text('reveal-copy', options.body ?? 'A shared identity turns the cut into a reveal.', 128, 368, 760, 200, 30, 'body', 'muted', { motion: entrance('rise', 360) }),
        box('hero-visual', 1120, 248, 560, 560, theme.accent, 'ellipse', { ...morph, motion: entrance('scale', 120, { duration: 900 }) }),
        box('hero-frame', 1200, 328, 400, 400, theme.secondary, 'roundRect', { radius: 32, motion: entrance('zoom', 320) }),
        text('hero-caption', options.eyebrow ?? 'HERO / SHARED ID', 1200, 736, 432, 64, 24, 'data-label', 'muted', { motion: entrance('fade', 520) }),
      ], 'dominant', { ...motion, transition })
    }
    case 'bento-kpi-grid': {
      const headline = title ?? 'Proof, in four signals'
      const metrics = options.metrics ?? [
        { value: '08', label: 'Pre-composed slide archetypes' },
        { value: '02', label: 'Native and browser outputs' },
        { value: '01', label: 'Contract across every renderer' },
      ]
      return slide(slideId, headline, id, [
        text('kpi-title', headline, 128, 120, 1600, 112, 48, 'title', 'ink', { motion: entrance('rise', 40) }),
        box('kpi-feature-panel', 128, 288, 800, 624, theme.secondary, 'rect', { stroke: theme.muted, lineWidth: 0.5, motion: entrance('fade', 80) }),
        box('kpi-panel-top', 960, 288, 832, 288, theme.secondary, 'rect', { stroke: theme.muted, lineWidth: 0.5, motion: entrance('fade', 180) }),
        box('kpi-panel-bottom', 960, 608, 832, 304, theme.secondary, 'rect', { stroke: theme.muted, lineWidth: 0.5, motion: entrance('fade', 280) }),
        text('kpi-feature-value', metrics[0]?.value ?? '08', 192, 352, 480, 192, 84, 'data-label', 'accent', { fontWeight: 650, tabularNumbers: true, motion: entrance('pop', 240, { duration: 760 }) }),
        text('kpi-feature-label', metrics[0]?.label ?? 'Pre-composed slide archetypes', 192, 568, 640, 144, 30, 'body', 'ink', { motion: entrance('rise', 400) }),
        text('kpi-feature-note', 'DESIGN LIBRARY', 192, 800, 480, 64, 24, 'data-label', 'muted', { motion: entrance('fade', 520) }),
        text('kpi-top-value', metrics[1]?.value ?? '02', 1024, 320, 384, 128, 56, 'data-label', 'accent', { fontWeight: 650, tabularNumbers: true, motion: entrance('pop', 320) }),
        text('kpi-top-label', metrics[1]?.label ?? 'Native and browser outputs', 1024, 464, 656, 112, 26, 'body', 'ink', { motion: entrance('rise', 440) }),
        text('kpi-bottom-value', metrics[2]?.value ?? '01', 1024, 640, 384, 128, 56, 'data-label', 'accent', { fontWeight: 650, tabularNumbers: true, motion: entrance('pop', 400) }),
        text('kpi-bottom-label', metrics[2]?.label ?? 'Contract across every renderer', 1024, 768, 656, 112, 26, 'body', 'ink', { motion: entrance('rise', 520) }),
      ], 'dominant', motion)
    }
    case 'split-device-showcase': {
      const headline = title ?? 'A stage for product truth'
      const bulletTexts = [
        'Show the whole product.',
        'Let details explain themselves.',
        'Keep context outside the frame.',
      ]
      return slide(slideId, headline, id, [
        text('device-title', headline, 128, 120, 1600, 112, 48, 'title', 'ink', { motion: entrance('rise', 40) }),
        box('device-shell', 128, 304, 792, 592, theme.secondary, 'roundRect', { rotate: -2, radius: 36, motion: entrance('drift', 100, { distance: 56, duration: 860 }) }),
        box('device-screen', 200, 376, 640, 448, theme.dominant, 'roundRect', { radius: 24, motion: entrance('fade', 280) }),
        text('device-ui-label', options.eyebrow ?? 'PRODUCT / LIVE FRAME', 256, 440, 528, 64, 24, 'data-label', 'muted', { motion: entrance('fade', 380) }),
        text('device-ui-copy', options.body ?? 'A clearer view of the work.', 256, 528, 528, 176, 32, 'body', 'ink', { motion: entrance('words', 460, { stagger: 70 }) }),
        ...bulletTexts.flatMap((value, index) => {
          const y = 312 + index * 192
          return [
            box(`proof-dot-${index + 1}`, 1000, y + 56, 32, 32, theme.accent, 'ellipse', { motion: entrance('pop', 240 + index * 160) }),
            text(`proof-${index + 1}`, value, 1072, y, 640, 144, 26, 'body', 'ink', { motion: entrance('slide-right', 300 + index * 160, { distance: 40 }) }),
          ]
        }),
      ], 'dominant', motion)
    }
    case 'timeline-glide': {
      const headline = title ?? 'The route from brief to deck'
      const steps = options.milestones ?? ['Contract', 'Archetypes', 'Validation', 'Output']
      const prefix = options.morphPrefix
      const positions = [256, 640, 1024, 1408]
      const elements: ElementDefinition[] = [
        text('timeline-title', headline, 128, 120, 1600, 112, 48, 'title', 'ink', { motion: entrance('rise', 40) }),
        text('timeline-intro', options.body ?? 'One source carries every decision to delivery.', 128, 264, 1280, 88, 26, 'body', 'muted', { motion: entrance('fade', 200) }),
        box('timeline-track', 296, 560, 1152, 16, theme.secondary, 'rect', { ...(prefix ? { morphId: `${prefix}-rail` } : {}), motion: entrance('wipe', 120) }),
      ]
      for (let index = 0; index < 4; index += 1) {
        const x = positions[index]!
        elements.push(box(
          `timeline-point-${index + 1}`, x, 528, 80, 80,
          index === 0 ? theme.accent : theme.secondary,
          'ellipse',
          { ...(prefix ? { morphId: `${prefix}-${index + 1}` } : {}), motion: entrance('pop', 240 + index * 120, { duration: 560 }) },
        ))
        elements.push(text(`timeline-step-${index + 1}`, steps[index] ?? `Step ${index + 1}`, x - 120, 664, 320, 72, 26, 'body', 'ink', { align: 'center', motion: entrance('rise', 360 + index * 120) }))
        elements.push(text(`timeline-index-${index + 1}`, `0${index + 1}`, x - 8, 792, 96, 56, 24, 'data-label', 'muted', { align: 'center', motion: entrance('fade', 480 + index * 120) }))
      }
      return slide(slideId, headline, id, elements, 'dominant', { ...motion, transition: prefix ? 'morph' : motion.transition })
    }
    case 'comparison-matrix': {
      const headline = title ?? 'One engine. Two outcomes.'
      const leftLabel = options.leftLabel ?? 'AD HOC SLIDES'
      const rightLabel = options.rightLabel ?? 'VESP ENGINE'
      const rows = [
        ['Layout checks', '1920 px bounds'],
        ['Shared objects', 'Stable morph IDs'],
        ['Deliverables', 'Editable plus browser'],
        ['Agent workflow', 'Five MCP tools'],
      ]
      return slide(slideId, headline, id, [
        text('matrix-title', headline, 128, 120, 1600, 112, 48, 'title', 'ink', { motion: entrance('rise', 40) }),
        box('matrix-left-panel', 128, 304, 768, 608, theme.secondary, 'rect', { motion: entrance('fade', 80) }),
        box('matrix-right-panel', 960, 304, 832, 608, theme.dominant, 'rect', { stroke: theme.accent, lineWidth: 1, motion: entrance('wipe', 220) }),
        text('matrix-left-head', leftLabel, 184, 336, 656, 56, 24, 'data-label', 'muted', { motion: entrance('fade', 260) }),
        text('matrix-right-head', rightLabel, 1016, 336, 720, 56, 24, 'data-label', 'accent', { motion: entrance('fade', 360) }),
        ...rows.flatMap(([left, right], index) => {
          const y = 432 + index * 112
          return [
            text(`matrix-left-${index + 1}`, left, 184, y, 656, 72, 26, 'data-label', 'ink', { motion: entrance('slide-left', 320 + index * 100, { distance: 32 }) }),
            text(`matrix-right-${index + 1}`, right, 1016, y, 720, 72, 26, 'data-label', 'dominant', { motion: entrance('slide-right', 420 + index * 100, { distance: 32 }) }),
          ]
        }),
      ], 'dominant', motion)
    }
    case 'quote-monument': {
      const headline = title ?? 'A promise worth keeping'
      const quote = options.quote ?? 'A deck should travel from intent to impact.'
      return slide(slideId, headline, id, [
        text('quote-title', headline, 128, 128, 1600, 112, 48, 'title', 'muted', { motion: entrance('fade', 60) }),
        text('quote-mark', '“', 128, 288, 88, 128, 60, 'data-label', 'accent', { fontFace: 'Georgia', valign: 'top', motion: entrance('zoom', 120) }),
        text('quote-copy', quote, 256, 288, 1424, 336, 60, 'quote', 'ink', { fontFace: 'Georgia', fontWeight: 500, valign: 'middle', lineSpacing: 1.05, motion: entrance('words', 180, { stagger: 100, duration: 820 }) }),
        box('quote-rule', 256, 712, 256, 8, theme.accent, 'rect', { motion: entrance('wipe', 760) }),
        text('quote-attribution', options.author ?? 'VEYRA / DESIGN PRINCIPLE', 256, 768, 720, 64, 24, 'data-label', 'muted', { motion: entrance('fade', 900) }),
      ], 'secondary', motion)
    }
    case 'closing-lockup': {
      const headline = title ?? 'Make the first frame count'
      return slide(slideId, headline, id, [
        text('closing-title', headline, 128, 256, 1648, 144, 56, 'title', 'ink', { valign: 'top', motion: entrance('words', 80, { stagger: 80 }) }),
        text('closing-body', options.body ?? 'The contract keeps every output on brief.', 128, 448, 1120, 152, 30, 'body', 'muted', { motion: entrance('rise', 380) }),
        box('closing-action', 128, 736, 448, 88, theme.accent, 'rect', { motion: entrance('wipe', 520) }),
        text('closing-action-label', options.eyebrow ?? 'BUILD WITH VESP', 160, 744, 384, 64, 24, 'data-label', 'dominant', { fontWeight: 650, motion: entrance('fade', 700) }),
        text('closing-lockup', `${options.author ?? 'VEYRA LABS'}\nDESIGN ENGINES`, 1328, 736, 368, 112, 24, 'data-label', 'muted', { valign: 'top', align: 'right', motion: entrance('fade', 820) }),
      ], 'dominant', motion)
    }
    case 'cinematic-zoom': {
      const headline = title ?? 'Ten times clearer'
      return slide(slideId, headline, id, [
        text('cinema-kicker', options.eyebrow ?? 'VEYRA / CINEMATIC', 128, 128, 560, 56, 24, 'data-label', 'muted', { motion: entrance('fade', 60) }),
        text('cinema-figure', '10×', 128, 248, 720, 320, 96, 'data-label', 'accent', { fontWeight: 650, tabularNumbers: true, motion: entrance('zoom', 120, { duration: 900 }) }),
        text('cinema-title', headline, 128, 592, 880, 224, 52, 'title', 'ink', { motion: entrance('words', 340, { stagger: 90 }) }),
        text('cinema-body', options.body ?? 'One object, one idea, one unmistakable frame.', 128, 824, 880, 120, 28, 'body', 'muted', { motion: entrance('rise', 620) }),
        box('cinema-hero', 1120, 224, 672, 592, theme.secondary, 'roundRect', { radius: 40, motion: entrance('scale', 100, { duration: 900 }) }),
        box('cinema-orbit', 1248, 352, 416, 416, theme.accent, 'ellipse', { motion: ambient('orbit', 4800, 24) }),
        text('cinema-caption', options.eyebrow ?? 'SCALE / IDENTITY', 1248, 800, 416, 56, 24, 'data-label', 'muted', { align: 'center', motion: entrance('fade', 760) }),
      ], 'dominant', motion)
    }
    case 'kinetic-statement': {
      const headline = title ?? 'Motion with intent'
      const statement = options.quote ?? 'Motion should clarify, not decorate.'
      return slide(slideId, headline, id, [
        text('kinetic-kicker', options.eyebrow ?? 'PRINCIPLE / 03', 128, 128, 560, 56, 24, 'data-label', 'muted', { motion: entrance('fade', 40) }),
        text('kinetic-title', headline, 128, 208, 1504, 112, 48, 'title', 'ink', { motion: entrance('rise', 80) }),
        text('kinetic-copy', statement, 128, 336, 1504, 304, 72, 'quote', 'ink', { fontFace: 'Georgia', fontWeight: 500, lineSpacing: 1.02, motion: entrance('words', 200, { stagger: 120, duration: 760 }) }),
        box('kinetic-rule', 128, 704, 320, 8, theme.accent, 'rect', { motion: entrance('wipe', 900) }),
        text('kinetic-note', options.body ?? 'Every move earns its place.', 128, 760, 960, 112, 28, 'body', 'muted', { motion: entrance('rise', 1020) }),
        box('kinetic-orb', 1408, 240, 320, 320, theme.accent, 'ellipse', { motion: ambient('pulse', 3600, 20) }),
      ], 'dominant', motion)
    }
    case 'parallax-orbit': {
      const headline = title ?? 'Depth without noise'
      return slide(slideId, headline, id, [
        text('orbit-title', headline, 128, 128, 1104, 112, 48, 'title', 'ink', { motion: entrance('words', 60, { stagger: 80 }) }),
        text('orbit-body', options.body ?? 'Three rings, three speeds, one calm field.', 128, 280, 880, 128, 28, 'body', 'muted', { motion: entrance('rise', 280) }),
        text('orbit-label', options.eyebrow ?? 'PARALLAX / DEPTH', 128, 792, 800, 64, 24, 'data-label', 'muted', { motion: entrance('fade', 520) }),
        box('orbit-outer', 1040, 224, 640, 640, theme.secondary, 'ellipse', { motion: { ...ambient('spin', 16000, 24), ...entrance('scale', 100, { duration: 900 }) } }),
        box('orbit-middle', 1136, 320, 448, 448, theme.accent, 'ellipse', { motion: ambient('float', 3200, 24) }),
        box('orbit-inner', 1232, 416, 256, 256, theme.dominant, 'ellipse', { motion: path([
          { at: 0, x: -16, y: 0 }, { at: 0.5, x: 16, y: 0 }, { at: 1, x: -16, y: 0 },
        ], 5200) }),
      ], 'dominant', motion)
    }
    case 'build-sequence': {
      const headline = title ?? 'Three steps, in order'
      const steps = options.milestones ?? ['Specify the contract', 'Compose the blocks', 'Validate every frame']
      const elements: ElementDefinition[] = [
        text('build-title', headline, 128, 128, 1504, 112, 48, 'title', 'ink', { motion: entrance('rise', 40) }),
        box('build-rail', 160, 304, 16, 608, theme.secondary, 'rect', { motion: entrance('wipe', 80) }),
      ]
      for (let index = 0; index < 3; index += 1) {
        const y = 320 + index * 200
        elements.push(box(`build-dot-${index + 1}`, 128, y, 80, 80, index === 0 ? theme.accent : theme.secondary, 'ellipse', { motion: entrance('pop', 180 + index * 220) }))
        elements.push(text(`build-step-${index + 1}`, steps[index] ?? `Step ${index + 1}`, 256, y + 8, 1216, 96, 30, 'body', 'ink', { motion: entrance('slide-right', 260 + index * 220, { distance: 48 }) }))
      }
      return slide(slideId, headline, id, elements, 'dominant', motion)
    }
    default:
      throw new Error(`Archetype "${id}" is listed but has no slide factory.`)
  }
}

export function listArchetypes(): ArchetypeSpec[] {
  return ARCHETYPES.map((item) => ({ ...item }))
}

export function getArchetype(id: string): ArchetypeSpec | undefined {
  const found = ARCHETYPES.find((item) => item.id === id)
  return found ? { ...found } : undefined
}

export function archetypeElementCount(slide: SlideDefinition): number {
  return slide.elements.length
}
