import { isMotionDirection, isMotionEasing, isSlideTransition, normalizeElementMotion, normalizeGlassSpec, normalizeKineticSpec, normalizeMorphSpec, normalizeSlideMotion } from './motion.js'
import { normalizeCameraSpec } from './camera.js'
import { THEMES } from './themes.js'
import { normalizeDeck } from './normalize.js'
import type { DeckDefinition, ElementDefinition, SlideDefinition } from './types.js'

interface ReactLikeElement {
  type: unknown
  props: Record<string, unknown>
}

interface Offset {
  x: number
  y: number
}

function isElement(value: unknown): value is ReactLikeElement {
  return value !== null && typeof value === 'object' && 'type' in value && 'props' in value
}

function tagOf(element: ReactLikeElement): string | undefined {
  if (typeof element.type !== 'function') return undefined
  return (element.type as { __vespTag?: string }).__vespTag
}

function childrenOf(value: unknown): unknown[] {
  if (Array.isArray(value)) return value.flatMap(childrenOf)
  if (value === null || value === undefined || typeof value === 'boolean') return []
  return [value]
}

function stringChildren(value: unknown): string {
  if (value === null || value === undefined || typeof value === 'boolean') return ''
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (Array.isArray(value)) return value.map(stringChildren).join('')
  if (!isElement(value)) return ''
  const marker = tagOf(value)
  if (marker && marker !== 'Text') {
    throw new Error(`<Text> can contain text only; found <${marker}>.`)
  }
  return stringChildren(value.props.children)
}

function numberProp(props: Record<string, unknown>, key: string): number {
  return typeof props[key] === 'number' ? (props[key] as number) : Number.NaN
}

function baseProps(props: Record<string, unknown>, offset: Offset, index: number, marker?: string) {
  const type = marker === 'MorphElement' || marker === 'GlassCard' ? 'box'
    : marker === 'KineticText' ? 'text'
      : typeof props.type === 'string' ? props.type : 'element'
  const id = typeof props.id === 'string' && props.id.length > 0 ? props.id : `${type}-${index + 1}`
  const motion = normalizeElementMotion(props.motion)
  const morph = normalizeMorphSpec(props.morph)
  const kinetic = marker === 'KineticText'
    ? normalizeKineticSpec(props.kinetic ?? {
      mode: props.mode, spring: props.spring, delay: props.delay,
      duration: props.duration, stagger: props.stagger, distance: props.distance,
    })
    : normalizeKineticSpec(props.kinetic)
  const glass = marker === 'GlassCard'
    ? normalizeGlassSpec(props.glass ?? { blur: props.blur, opacity: props.opacity, border: props.border })
    : normalizeGlassSpec(props.glass)
  const layoutId = typeof props.morphId === 'string' && props.morphId.length > 0
    ? props.morphId
    : typeof props.layoutId === 'string' && props.layoutId.length > 0 ? props.layoutId : undefined
  return {
    id,
    ...(layoutId ? { morphId: layoutId } : {}),
    ...(morph ? { morph } : {}),
    x: numberProp(props, 'x') + offset.x,
    y: numberProp(props, 'y') + offset.y,
    width: numberProp(props, 'width'),
    height: numberProp(props, 'height'),
    ...(typeof props.background === 'boolean' ? { background: props.background } : {}),
    ...(typeof props.opacity === 'number' ? { opacity: props.opacity } : {}),
    ...(typeof props.rotate === 'number' ? { rotate: props.rotate } : {}),
    ...(typeof props.zIndex === 'number' ? { zIndex: props.zIndex } : {}),
    ...(typeof props.excludeFromWordCount === 'boolean' ? { excludeFromWordCount: props.excludeFromWordCount } : {}),
    ...(motion ? { motion } : {}),
    ...(kinetic ? { kinetic } : {}),
    ...(glass ? { glass } : {}),
  }
}

function parseElement(value: unknown, offset: Offset, index: number): ElementDefinition[] {
  if (!isElement(value)) return []
  const marker = tagOf(value)
  const props = value.props
  if (marker === 'Camera') return []
  const base = baseProps(props, offset, index, marker)

  if (marker === 'Text' || marker === 'KineticText') {
    return [{
      ...base,
      type: 'text',
      text: typeof props.text === 'string' ? props.text : stringChildren(props.children).replace(/\s+/g, ' ').trim(),
      ...(typeof props.role === 'string' ? { role: props.role as never } : {}),
      ...(typeof props.fontSize === 'number' ? { fontSize: props.fontSize } : {}),
      ...(typeof props.fontFace === 'string' ? { fontFace: props.fontFace } : {}),
      ...(typeof props.fontWeight === 'number' || typeof props.fontWeight === 'string' ? { fontWeight: props.fontWeight as never } : {}),
      ...(typeof props.tabularNumbers === 'boolean' ? { tabularNumbers: props.tabularNumbers } : {}),
      ...(typeof props.color === 'string' ? { color: props.color } : {}),
      ...(props.align === 'left' || props.align === 'center' || props.align === 'right' ? { align: props.align } : {}),
      ...(props.valign === 'top' || props.valign === 'middle' || props.valign === 'bottom' ? { valign: props.valign } : {}),
      ...(typeof props.italic === 'boolean' ? { italic: props.italic } : {}),
      ...(typeof props.letterSpacing === 'number' ? { letterSpacing: props.letterSpacing } : {}),
      ...(typeof props.lineSpacing === 'number' ? { lineSpacing: props.lineSpacing } : {}),
      ...(props.fit === 'shrink' || props.fit === 'none' ? { fit: props.fit } : {}),
    } as ElementDefinition]
  }

  if (marker === 'Image') {
    return [{
      ...base,
      type: 'image',
      src: typeof props.src === 'string' ? props.src : '',
      alt: typeof props.alt === 'string' ? props.alt : '',
      ...(props.fit === 'cover' || props.fit === 'contain' ? { fit: props.fit } : {}),
      ...(typeof props.radius === 'number' ? { radius: props.radius } : {}),
    } as ElementDefinition]
  }

  if (marker === 'Box' || marker === 'MorphElement' || marker === 'Shape' || marker === 'GlassCard') {
    const type = marker === 'Shape' ? 'shape' : 'box'
    const shape = typeof props.shape === 'string' ? props.shape : 'rect'
    const element = {
      ...base,
      type,
      shape,
      ...(typeof props.fill === 'string' ? { fill: props.fill } : {}),
      ...(typeof props.stroke === 'string' ? { stroke: props.stroke } : {}),
      ...(typeof props.lineWidth === 'number' ? { lineWidth: props.lineWidth } : {}),
      ...(typeof props.radius === 'number' ? { radius: props.radius } : {}),
    } as unknown as ElementDefinition
    const descendants = childrenOf(props.children).flatMap((child, childIndex) =>
      parseElement(child, { x: base.x, y: base.y }, childIndex),
    )
    return [element, ...descendants]
  }

  if (value.type === Symbol.for('react.fragment')) {
    return childrenOf(props.children).flatMap((child, childIndex) => parseElement(child, offset, childIndex))
  }

  if (typeof value.type === 'function') {
    const rendered = (value.type as (props: Record<string, unknown>) => unknown)(props)
    return parseElement(rendered, offset, index)
  }

  if (typeof value.type === 'string') {
    throw new Error(`Unsupported intrinsic <${value.type}> in a Vesp slide. Use Text, KineticText, Box, MorphElement, GlassCard, Shape, Image, or Camera.`)
  }

  return []
}

function parseSlide(value: unknown, index: number): SlideDefinition {
  if (!isElement(value) || tagOf(value) !== 'Slide') {
    throw new Error(`Deck child ${index + 1} must be a <Slide>.`)
  }
  const props = value.props
  const children = childrenOf(props.children)
  const cameraChild = children.find((child) => isElement(child) && tagOf(child) === 'Camera')
  const camera = normalizeCameraSpec(props.camera)
    ?? normalizeCameraSpec(cameraChild && isElement(cameraChild) ? cameraChild.props : undefined)
  const slideElements = children
    .filter((child) => !isElement(child) || tagOf(child) !== 'Camera')
    .flatMap((child, childIndex) => parseElement(child, { x: 0, y: 0 }, childIndex))
  const slideMotion = normalizeSlideMotion(props.slideMotion)
  const direction = isMotionDirection(props.direction) ? props.direction : undefined
  const easing = isMotionEasing(props.easing) ? props.easing : undefined
  const explicitMotion = slideMotion || direction || easing
    ? { ...(slideMotion ?? {}), ...(direction ? { direction } : {}), ...(easing ? { easing } : {}) }
    : undefined
  return {
    id: typeof props.id === 'string' ? props.id : `slide-${index + 1}`,
    title: typeof props.title === 'string' ? props.title : '',
    ...(typeof props.archetype === 'string' ? { archetype: props.archetype } : {}),
    ...(typeof props.backgroundColor === 'string' ? { backgroundColor: props.backgroundColor } : {}),
    ...(isSlideTransition(props.transition) ? { transition: props.transition } : {}),
    ...(typeof props.duration === 'number' ? { duration: props.duration } : {}),
    ...(explicitMotion ? { slideMotion: explicitMotion } : {}),
    ...(camera ? { camera } : {}),
    ...(typeof props.notes === 'string' ? { notes: props.notes } : {}),
    elements: slideElements,
  }
}

function slideChildren(value: unknown): unknown[] {
  return childrenOf(value).flatMap((child) => {
    if (isElement(child) && child.type === Symbol.for('react.fragment')) return slideChildren(child.props.children)
    return [child]
  })
}

export function deckFromJsx(value: unknown): DeckDefinition {
  if (!isElement(value) || tagOf(value) !== 'Deck') {
    throw new Error('The TSX module must default-export a <Deck> element or a component that returns one.')
  }
  const props = value.props
  const theme = props.theme ?? THEMES.obsidian
  const slides = slideChildren(props.children).map(parseSlide)
  return normalizeDeck({
    schema: 'vesp/v1',
    title: props.title,
    author: props.author,
    theme,
    slides,
  })
}
