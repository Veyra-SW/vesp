/**
 * Deterministic FLIP (First, Last, Invert, Play) interpolation for shared
 * elements. All geometry is authored in the 1920 × 1080 canvas, so a flight is
 * a pure function of the slide clock and never depends on viewport measurement.
 */
import { EASING_CURVES, easingCurve, resolvedDuration } from '../contract/motion.js'
import type { MotionEasing, MorphProperty } from '../contract/motion.js'
import type { ColorRef, DeckDefinition, ElementDefinition, Theme } from '../contract/types.js'
import { MORPH_PROPERTIES } from '../contract/motion.js'
import { asHex } from '../linter/colors.js'

export interface MorphBox {
  x: number
  y: number
  width: number
  height: number
  rotate: number
  opacity: number
  radius: number
  background: string
  color: string
}

export interface MorphFlight {
  fromSlide: number
  toSlide: number
  layoutId: string
  sourceId: string
  targetId: string
  easing: MotionEasing
  duration: number
  properties: readonly MorphProperty[]
  first: MorphBox
  last: MorphBox
}

export interface FlipFrame {
  /** Translation from the last box, in canvas pixels. */
  x: number
  y: number
  scaleX: number
  scaleY: number
  /** Relative rotation from the last box, in degrees. */
  rotate: number
  opacity: number
  radius: number
  background: string
  color: string
}

type Curve = readonly [number, number, number, number]

const DEFAULT_CURVE: Curve = [0.16, 1, 0.3, 1]

const NAMED_CURVES: Record<string, Curve> = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value))
const lerp = (from: number, to: number, progress: number): number => from + (to - from) * progress

function curveFor(easing: MotionEasing): Curve {
  const css = easingCurve(easing)
  if (NAMED_CURVES[css]) return NAMED_CURVES[css]!
  const numbers = /cubic-bezier\(([^)]+)\)/i.exec(css)?.[1]?.split(',').map(Number)
  if (numbers?.length === 4 && numbers.every(Number.isFinite)) {
    return [numbers[0]!, numbers[1]!, numbers[2]!, numbers[3]!]
  }
  return DEFAULT_CURVE
}

/** Solve x(t) = progress for a CSS cubic-bezier, then evaluate y(t). */
export function cubicBezier(easing: MotionEasing, progress: number): number {
  const [x1, y1, x2, y2] = curveFor(easing)
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const x = clamp(progress, 0, 1)
  let t = x
  for (let step = 0; step < 12; step += 1) {
    const estimate = ((ax * t + bx) * t + cx) * t - x
    const derivative = (3 * ax * t + 2 * bx) * t + cx
    if (Math.abs(derivative) < 1e-6) break
    t = clamp(t - estimate / derivative, 0, 1)
  }
  return ((ay * t + by) * t + cy) * t
}

function channels(value: string): [number, number, number] | undefined {
  const hex = /^#?([0-9a-f]{6})$/i.exec(value.trim())
  if (hex) {
    const bits = Number.parseInt(hex[1]!, 16)
    return [(bits >> 16) & 255, (bits >> 8) & 255, bits & 255]
  }
  const rgb = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(value.trim())
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
  return undefined
}

/** Blend two authored colors in sRGB. Transparent sides snap to the opaque color. */
export function mixColor(from: string, to: string, progress: number): string {
  const a = channels(from)
  const b = channels(to)
  if (!a || !b) return progress < 1 ? from : to
  const channel = (index: number): string => Math.round(clamp(lerp(a[index]!, b[index]!, progress), 0, 255))
    .toString(16).padStart(2, '0').toUpperCase()
  return `#${channel(0)}${channel(1)}${channel(2)}`
}

function resolvedColor(value: ColorRef | undefined, theme: Theme, fallback: 'dominant' | 'secondary' | 'accent' | 'ink' | 'muted'): string {
  if (!value || value === 'transparent') return 'transparent'
  try {
    return `#${asHex(value, theme, fallback)}`
  } catch {
    return typeof value === 'string' ? value : 'transparent'
  }
}

function elementRadius(element: ElementDefinition): number {
  if (element.type === 'text') return 0
  if (element.type === 'image') return element.radius ?? 0
  if (element.shape === 'ellipse') return Math.min(element.width, element.height) / 2
  return element.radius ?? 0
}

function morphBox(element: ElementDefinition, deck: DeckDefinition): MorphBox {
  const isText = element.type === 'text'
  const shape = element.type === 'box' || element.type === 'shape'
  return {
    x: element.x,
    y: element.y,
    width: element.width,
    height: element.height,
    rotate: element.rotate ?? 0,
    opacity: element.opacity ?? 1,
    radius: elementRadius(element),
    background: isText || !shape ? 'transparent' : resolvedColor(element.fill, deck.theme, 'secondary'),
    color: isText || !shape
      ? (isText ? resolvedColor(element.color, deck.theme, 'ink') : 'transparent')
      : (element.stroke ? resolvedColor(element.stroke, deck.theme, 'ink') : 'transparent'),
  }
}

/** Find every shared element on consecutive slides, in destination order. */
export function buildMorphFlights(deck: DeckDefinition): MorphFlight[] {
  const flights: MorphFlight[] = []
  for (let toSlide = 1; toSlide < deck.slides.length; toSlide += 1) {
    const from = deck.slides[toSlide - 1]!
    const to = deck.slides[toSlide]!
    const before = new Map<string, ElementDefinition>()
    for (const element of from.elements) {
      if (element.morphId && !before.has(element.morphId)) before.set(element.morphId, element)
    }
    const slideDuration = resolvedDuration(to.duration)
    for (const target of to.elements) {
      if (!target.morphId) continue
      const source = before.get(target.morphId)
      // PowerPoint can only morph like-for-like OOXML object containers.
      // The same element id on two slides is normal for a morph pair, so only
      // type compatibility gates the flight.
      if (!source || source.type !== target.type) continue
      const spec = target.morph ?? source.morph
      flights.push({
        fromSlide: toSlide - 1,
        toSlide,
        layoutId: target.morphId,
        sourceId: source.id ?? '',
        targetId: target.id ?? '',
        easing: spec?.easing ?? to.slideMotion?.easing ?? 'out-expo',
        duration: spec?.duration ?? Math.round(slideDuration * 0.86),
        properties: spec?.properties ?? MORPH_PROPERTIES,
        first: morphBox(source, deck),
        last: morphBox(target, deck),
      })
    }
  }
  return flights
}

export function morphFlightsBySlide(deck: DeckDefinition): MorphFlight[][] {
  const grouped: MorphFlight[][] = deck.slides.map(() => [])
  for (const flight of buildMorphFlights(deck)) grouped[flight.toSlide]?.push(flight)
  return grouped
}

/**
 * Sample one FLIP flight. At progress 0 the last box is inverted into the
 * first; at progress 1 every transform is identity and the destination is exact.
 */
export function sampleFlip(flight: MorphFlight, progress: number): FlipFrame {
  const eased = cubicBezier(flight.easing, progress)
  const has = (property: MorphProperty): boolean => flight.properties.includes(property)
  const { first, last } = flight
  return {
    x: has('x') ? lerp(first.x - last.x, 0, eased) : 0,
    y: has('y') ? lerp(first.y - last.y, 0, eased) : 0,
    scaleX: has('scale') && last.width > 0 ? lerp(first.width / last.width, 1, eased) : 1,
    scaleY: has('scale') && last.height > 0 ? lerp(first.height / last.height, 1, eased) : 1,
    rotate: has('rotate') ? lerp(first.rotate - last.rotate, 0, eased) : 0,
    opacity: has('opacity') ? lerp(first.opacity, last.opacity, eased) : last.opacity,
    radius: has('borderRadius') ? lerp(first.radius, last.radius, eased) : last.radius,
    background: has('color') ? mixColor(first.background, last.background, eased) : last.background,
    color: has('color') ? mixColor(first.color, last.color, eased) : last.color,
  }
}
