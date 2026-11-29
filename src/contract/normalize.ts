import { THEMES } from './themes.js'
import { normalizeCameraSpec } from './camera.js'
import { normalizeElementMotion, normalizeGlassSpec, normalizeKineticSpec, normalizeMorphSpec, normalizeSlideMotion } from './motion.js'
import { VESP_SCHEMA } from './types.js'
import type { DeckDefinition, ElementDefinition, SlideDefinition, Theme } from './types.js'

const RECORD = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}

function finiteOrNaN(value: unknown): number {
  return typeof value === 'number' ? value : Number.NaN
}

function colorValue(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}

function themeFrom(value: unknown): Theme {
  const raw = RECORD(value)
  const mode = typeof raw.mode === 'string' ? raw.mode : 'obsidian'
  const base = THEMES[mode as keyof typeof THEMES] ?? THEMES.obsidian
  const rawPalette = RECORD(raw.palette)
  const rawUsage = RECORD(rawPalette.usage)
  return {
    mode: mode as Theme['mode'],
    palette: {
      dominant: colorValue(rawPalette.dominant, base.palette.dominant),
      secondary: colorValue(rawPalette.secondary, base.palette.secondary),
      accent: colorValue(rawPalette.accent, base.palette.accent),
      ink: colorValue(rawPalette.ink, base.palette.ink),
      muted: colorValue(rawPalette.muted, base.palette.muted),
      usage: {
        dominant: finiteOrNaN(rawUsage.dominant ?? base.palette.usage.dominant),
        secondary: finiteOrNaN(rawUsage.secondary ?? base.palette.usage.secondary),
        accent: finiteOrNaN(rawUsage.accent ?? base.palette.usage.accent),
      },
    },
  }
}

function elementFrom(value: unknown, index: number): ElementDefinition {
  const raw = RECORD(value)
  const type = typeof raw.type === 'string' ? raw.type : 'unknown'
  const motion = normalizeElementMotion(raw.motion)
  const morph = normalizeMorphSpec(raw.morph)
  const kinetic = normalizeKineticSpec(raw.kinetic)
  const glass = normalizeGlassSpec(raw.glass)
  const layoutId = typeof raw.morphId === 'string' && raw.morphId.length > 0
    ? raw.morphId
    : typeof raw.layoutId === 'string' && raw.layoutId.length > 0 ? raw.layoutId : undefined
  const base = {
    id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : `${type}-${index + 1}`,
    ...(layoutId ? { morphId: layoutId } : {}),
    ...(morph ? { morph } : {}),
    x: finiteOrNaN(raw.x),
    y: finiteOrNaN(raw.y),
    width: finiteOrNaN(raw.width),
    height: finiteOrNaN(raw.height),
    ...(typeof raw.background === 'boolean' ? { background: raw.background } : {}),
    ...(typeof raw.opacity === 'number' ? { opacity: raw.opacity } : {}),
    ...(typeof raw.rotate === 'number' ? { rotate: raw.rotate } : {}),
    ...(typeof raw.zIndex === 'number' ? { zIndex: raw.zIndex } : {}),
    ...(typeof raw.excludeFromWordCount === 'boolean' ? { excludeFromWordCount: raw.excludeFromWordCount } : {}),
    ...(motion ? { motion } : {}),
    ...(kinetic ? { kinetic } : {}),
    ...(glass ? { glass } : {}),
  }

  if (type === 'text') {
    return {
      ...base,
      type,
      text: typeof raw.text === 'string' ? raw.text : '',
      ...(typeof raw.role === 'string' ? { role: raw.role as never } : {}),
      ...(typeof raw.fontSize === 'number' ? { fontSize: raw.fontSize } : {}),
      ...(typeof raw.fontFace === 'string' ? { fontFace: raw.fontFace } : {}),
      ...(typeof raw.fontWeight === 'number' || typeof raw.fontWeight === 'string'
        ? { fontWeight: raw.fontWeight as never }
        : {}),
      ...(typeof raw.tabularNumbers === 'boolean' ? { tabularNumbers: raw.tabularNumbers } : {}),
      ...(typeof raw.color === 'string' ? { color: raw.color } : {}),
      ...(raw.align === 'left' || raw.align === 'center' || raw.align === 'right' ? { align: raw.align } : {}),
      ...(raw.valign === 'top' || raw.valign === 'middle' || raw.valign === 'bottom' ? { valign: raw.valign } : {}),
      ...(typeof raw.italic === 'boolean' ? { italic: raw.italic } : {}),
      ...(typeof raw.letterSpacing === 'number' ? { letterSpacing: raw.letterSpacing } : {}),
      ...(typeof raw.lineSpacing === 'number' ? { lineSpacing: raw.lineSpacing } : {}),
      ...(raw.fit === 'shrink' || raw.fit === 'none' ? { fit: raw.fit } : {}),
    } as ElementDefinition
  }

  if (type === 'image') {
    return {
      ...base,
      type,
      src: typeof raw.src === 'string' ? raw.src : '',
      alt: typeof raw.alt === 'string' ? raw.alt : '',
      ...(raw.fit === 'cover' || raw.fit === 'contain' ? { fit: raw.fit } : {}),
      ...(typeof raw.radius === 'number' ? { radius: raw.radius } : {}),
    } as ElementDefinition
  }

  if (type === 'box' || type === 'shape') {
    return {
      ...base,
      type,
      ...(typeof raw.shape === 'string' ? { shape: raw.shape as never } : {}),
      ...(typeof raw.fill === 'string' ? { fill: raw.fill } : {}),
      ...(typeof raw.stroke === 'string' ? { stroke: raw.stroke } : {}),
      ...(typeof raw.lineWidth === 'number' ? { lineWidth: raw.lineWidth } : {}),
      ...(typeof raw.radius === 'number' ? { radius: raw.radius } : {}),
    } as ElementDefinition
  }

  return { ...base, type } as unknown as ElementDefinition
}

export function normalizeDeck(value: unknown): DeckDefinition {
  const raw = RECORD(value)
  const rawSlides = Array.isArray(raw.slides) ? raw.slides : []
  const slides = rawSlides.map((value, slideIndex): SlideDefinition => {
    const slide = RECORD(value)
    const elements = Array.isArray(slide.elements) ? slide.elements.map(elementFrom) : []
    // Unknown strings are kept so the linter can report them; renderers fall back safely.
    const transition = typeof slide.transition === 'string'
      ? (slide.transition as SlideDefinition['transition'])
      : slideIndex === 0 ? 'none' : 'morph'
    const slideMotion = normalizeSlideMotion(slide.slideMotion)
    const camera = normalizeCameraSpec(slide.camera)
    return {
      id: typeof slide.id === 'string' && slide.id.length > 0 ? slide.id : `slide-${slideIndex + 1}`,
      title: typeof slide.title === 'string' ? slide.title : '',
      ...(typeof slide.archetype === 'string' ? { archetype: slide.archetype } : {}),
      backgroundColor: typeof slide.backgroundColor === 'string' ? slide.backgroundColor : 'dominant',
      transition,
      ...(typeof slide.duration === 'number' ? { duration: slide.duration } : {}),
      ...(slideMotion ? { slideMotion } : {}),
      ...(camera ? { camera } : {}),
      ...(typeof slide.notes === 'string' ? { notes: slide.notes } : {}),
      elements,
    }
  })

  const metadata = RECORD(raw.metadata)
  return {
    schema: VESP_SCHEMA,
    title: typeof raw.title === 'string' ? raw.title : '',
    ...(typeof raw.author === 'string' ? { author: raw.author } : {}),
    theme: themeFrom(raw.theme),
    slides,
    ...(Object.keys(metadata).length > 0 ? { metadata: metadata as DeckDefinition['metadata'] } : {}),
  }
}
