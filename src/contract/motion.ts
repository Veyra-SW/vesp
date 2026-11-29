/**
 * Vesp motion vocabulary. This module is part of the contract layer: every
 * renderer and the linter consume these names, and no renderer invents its own
 * animation authoring model. All timing is in milliseconds and all animation
 * state is a pure function of a slide clock, so exports stay deterministic.
 */

export const SLIDE_TRANSITIONS = [
  'none', 'cut', 'fade', 'morph', 'push', 'slide', 'wipe', 'reveal', 'cover',
  'zoom', 'flip', 'rise', 'depth', 'curtain', 'dissolve', 'glitch',
] as const
export type SlideTransition = (typeof SLIDE_TRANSITIONS)[number]

export const MOTION_DIRECTIONS = ['left', 'right', 'up', 'down'] as const
export type MotionDirection = (typeof MOTION_DIRECTIONS)[number]

export const MOTION_EASINGS = [
  'linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out', 'out-expo',
  'out-quint', 'out-cubic', 'in-out-cubic', 'spring', 'snap',
] as const
export type MotionEasing = (typeof MOTION_EASINGS)[number]

export const ENTRANCE_EFFECTS = [
  'none', 'fade', 'rise', 'fall', 'slide-left', 'slide-right', 'slide-up',
  'slide-down', 'scale', 'pop', 'zoom', 'blur', 'flip', 'reveal', 'wipe',
  'words', 'chars', 'typewriter', 'drift',
] as const
export type EntranceEffect = (typeof ENTRANCE_EFFECTS)[number]

export const AMBIENT_EFFECTS = ['none', 'float', 'pulse', 'spin', 'orbit', 'sway', 'breathe', 'shimmer'] as const
export type AmbientEffect = (typeof AMBIENT_EFFECTS)[number]

/** PowerPoint's three Start modes, available on every object effect. */
export const MOTION_STARTS = ['on-click', 'with-previous', 'after-previous'] as const
export type MotionStart = (typeof MOTION_STARTS)[number]

/** Native emphasis effects that act on an object already on the slide. */
export const EMPHASIS_EFFECTS = ['none', 'pulse', 'spin', 'teeter', 'grow', 'blink'] as const
export type EmphasisEffect = (typeof EMPHASIS_EFFECTS)[number]

/** Native exit effects, the mirror of the entrance group. */
export const EXIT_EFFECTS = ['none', 'fade', 'fly-out', 'wipe', 'zoom', 'disappear'] as const
export type ExitEffect = (typeof EXIT_EFFECTS)[number]

export const DEFAULT_SLIDE_DURATION = 1100
export const DEFAULT_ENTRANCE_DURATION = 620
export const MIN_SLIDE_DURATION = 120
export const MAX_SLIDE_DURATION = 8000

export const EASING_CURVES: Record<MotionEasing, string> = {
  linear: 'linear',
  ease: 'ease',
  'ease-in': 'ease-in',
  'ease-out': 'ease-out',
  'ease-in-out': 'ease-in-out',
  'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
  'out-quint': 'cubic-bezier(0.22, 1, 0.36, 1)',
  'out-cubic': 'cubic-bezier(0.33, 1, 0.68, 1)',
  'in-out-cubic': 'cubic-bezier(0.65, 0, 0.35, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  snap: 'cubic-bezier(0.85, 0, 0.15, 1)',
}

export interface MotionTransform {
  /** Horizontal offset from the authored x position, in canvas pixels. */
  x?: number
  /** Vertical offset from the authored y position, in canvas pixels. */
  y?: number
  scale?: number
  rotate?: number
  opacity?: number
  /** Gaussian blur radius in canvas pixels. */
  blur?: number
}

export interface MotionEntrance {
  effect: EntranceEffect
  /** Delay from the start of the slide timeline. */
  delay?: number
  duration?: number
  easing?: MotionEasing
  /** Travel distance for directional effects, in canvas pixels. */
  distance?: number
  /** Per-unit delay for words/chars/typewriter effects. */
  stagger?: number
  /** Override the effect's implicit start transform. */
  from?: MotionTransform
  /** PowerPoint Start mode. The browser timeline treats it as a delay. */
  start?: MotionStart
  /** Element id of a click target, mapped to PowerPoint's "On Click of". */
  trigger?: string
}

export interface MotionKeyframe extends MotionTransform {
  /** Normalized position in the timeline, from 0 to 1. */
  at: number
  easing?: MotionEasing
}

export interface MotionPath {
  /** At least two keyframes with strictly increasing `at` values. */
  keyframes: MotionKeyframe[]
  /** Repeat the path on a fixed period instead of playing it once. */
  repeat?: boolean
  period?: number
  start?: MotionStart
  trigger?: string
}

/** Emphasis plays after an object is visible: pulse, spin, teeter, grow, blink. */
export interface MotionEmphasis {
  effect: EmphasisEffect
  delay?: number
  duration?: number
  easing?: MotionEasing
  /** Repeat count, or an indefinite ambient loop. */
  repeat?: number | 'indefinite'
  start?: MotionStart
  trigger?: string
}

/** Exit removes an object after its beat. */
export interface MotionExit {
  effect: ExitEffect
  delay?: number
  duration?: number
  direction?: MotionDirection
  easing?: MotionEasing
  start?: MotionStart
  trigger?: string
}

export interface MotionAmbient {
  effect: AmbientEffect
  /** Full cycle length in milliseconds. */
  period?: number
  amplitude?: number
  easing?: MotionEasing
}

export interface ElementMotion {
  entrance?: MotionEntrance
  path?: MotionPath
  ambient?: MotionAmbient
  emphasis?: MotionEmphasis
  exit?: MotionExit
  /** Reveal separate lines of a text element one paragraph at a time. */
  byParagraph?: boolean
}

export interface SlideMotion {
  direction?: MotionDirection
  easing?: MotionEasing
}

/** Properties a shared element can interpolate during a Morph/FLIP flight. */
export const MORPH_PROPERTIES = ['x', 'y', 'scale', 'rotate', 'opacity', 'borderRadius', 'color'] as const
export type MorphProperty = (typeof MORPH_PROPERTIES)[number]

/**
 * Contract-owned Morph tuning. `layoutId` (or its canonical `morphId` form)
 * supplies identity; this object only controls how the shared object travels.
 */
export interface MorphSpec {
  easing?: MotionEasing
  /** Flight length in milliseconds. Defaults to 86% of the destination slide. */
  duration?: number
  properties?: MorphProperty[]
}

/** Token units for spring typography. `line` builds one block per paragraph. */
export const KINETIC_MODES = ['word', 'char', 'line'] as const
export type KineticMode = (typeof KINETIC_MODES)[number]

/**
 * Contract-owned spring curves. The numbers are a damping ratio (zeta) and an
 * undamped angular frequency over a normalized token timeline; both renderers
 * sample the same second-order step response from these values.
 */
export const SPRING_PRESETS = Object.freeze({
  snappy: { damping: 0.45, frequency: 13 },
  smooth: { damping: 0.8, frequency: 9 },
} as const)
export type SpringPreset = keyof typeof SPRING_PRESETS

export interface KineticSpec {
  mode?: KineticMode
  spring?: SpringPreset
  /** Delay before the first token, in milliseconds. */
  delay?: number
  /** Individual token settle time, in milliseconds. */
  duration?: number
  /** Per-token offset, in milliseconds. */
  stagger?: number
  /** Travel distance for each token, in canvas pixels. */
  distance?: number
}

/** Browser-only material: PowerPoint has no backdrop-filter equivalent. */
export interface GlassSpec {
  /** Backdrop blur radius in canvas pixels. */
  blur?: number
  /** Fill opacity from 0 to 1 over the palette tint. */
  opacity?: number
  /** Specular border width in pixels. */
  border?: number
}

const RECORD = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}

function oneOf<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (values as readonly string[]).includes(value)
}

function numberOrUndefined(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

export function isSlideTransition(value: unknown): value is SlideTransition {
  return oneOf(SLIDE_TRANSITIONS, value)
}

export function isEntranceEffect(value: unknown): value is EntranceEffect {
  return oneOf(ENTRANCE_EFFECTS, value)
}

export function isAmbientEffect(value: unknown): value is AmbientEffect {
  return oneOf(AMBIENT_EFFECTS, value)
}

export function isMotionEasing(value: unknown): value is MotionEasing {
  return oneOf(MOTION_EASINGS, value)
}

export function isMotionStart(value: unknown): value is MotionStart {
  return oneOf(MOTION_STARTS, value)
}

export function isEmphasisEffect(value: unknown): value is EmphasisEffect {
  return oneOf(EMPHASIS_EFFECTS, value)
}

export function isExitEffect(value: unknown): value is ExitEffect {
  return oneOf(EXIT_EFFECTS, value)
}

export function isMotionDirection(value: unknown): value is MotionDirection {
  return oneOf(MOTION_DIRECTIONS, value)
}

export function isKineticMode(value: unknown): value is KineticMode {
  return oneOf(KINETIC_MODES, value)
}

export function isSpringPreset(value: unknown): value is SpringPreset {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(SPRING_PRESETS, value)
}

function transformFrom(value: unknown): MotionTransform | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  const raw = RECORD(value)
  const result: MotionTransform = {}
  for (const key of ['x', 'y', 'scale', 'rotate', 'opacity', 'blur'] as const) {
    const number = numberOrUndefined(raw[key])
    if (number !== undefined) result[key] = number
  }
  return Object.keys(result).length > 0 ? result : undefined
}

function startAndTrigger(raw: Record<string, unknown>): { start?: MotionStart; trigger?: string } {
  const result: { start?: MotionStart; trigger?: string } = {}
  if (isMotionStart(raw.start)) result.start = raw.start
  if (typeof raw.trigger === 'string' && raw.trigger.trim()) result.trigger = raw.trigger.trim()
  return result
}

export function normalizeElementMotion(value: unknown): ElementMotion | undefined {
  const raw = RECORD(value)
  const motion: ElementMotion = {}
  const entranceRaw = RECORD(raw.entrance)
  if (isEntranceEffect(entranceRaw.effect)) {
    const entrance: MotionEntrance = { effect: entranceRaw.effect, ...startAndTrigger(entranceRaw) }
    for (const key of ['delay', 'duration', 'distance', 'stagger'] as const) {
      const number = numberOrUndefined(entranceRaw[key])
      if (number !== undefined) entrance[key] = number
    }
    if (isMotionEasing(entranceRaw.easing)) entrance.easing = entranceRaw.easing
    const from = transformFrom(entranceRaw.from)
    if (from) entrance.from = from
    motion.entrance = entrance
  }
  const ambientRaw = RECORD(raw.ambient)
  if (isAmbientEffect(ambientRaw.effect)) {
    const ambient: MotionAmbient = { effect: ambientRaw.effect }
    const period = numberOrUndefined(ambientRaw.period)
    const amplitude = numberOrUndefined(ambientRaw.amplitude)
    if (period !== undefined) ambient.period = period
    if (amplitude !== undefined) ambient.amplitude = amplitude
    if (isMotionEasing(ambientRaw.easing)) ambient.easing = ambientRaw.easing
    motion.ambient = ambient
  }
  const emphasisRaw = RECORD(raw.emphasis)
  if (isEmphasisEffect(emphasisRaw.effect) && emphasisRaw.effect !== 'none') {
    const emphasis: MotionEmphasis = { effect: emphasisRaw.effect, ...startAndTrigger(emphasisRaw) }
    for (const key of ['delay', 'duration'] as const) {
      const number = numberOrUndefined(emphasisRaw[key])
      if (number !== undefined) emphasis[key] = number
    }
    if (isMotionEasing(emphasisRaw.easing)) emphasis.easing = emphasisRaw.easing
    const repeat = numberOrUndefined(emphasisRaw.repeat)
    if (repeat !== undefined && repeat >= 1) emphasis.repeat = Math.floor(repeat)
    else if (emphasisRaw.repeat === 'indefinite') emphasis.repeat = 'indefinite'
    motion.emphasis = emphasis
  }
  const exitRaw = RECORD(raw.exit)
  if (isExitEffect(exitRaw.effect) && exitRaw.effect !== 'none') {
    const exit: MotionExit = { effect: exitRaw.effect, ...startAndTrigger(exitRaw) }
    for (const key of ['delay', 'duration'] as const) {
      const number = numberOrUndefined(exitRaw[key])
      if (number !== undefined) exit[key] = number
    }
    if (isMotionDirection(exitRaw.direction)) exit.direction = exitRaw.direction
    if (isMotionEasing(exitRaw.easing)) exit.easing = exitRaw.easing
    motion.exit = exit
  }
  if (raw.byParagraph === true) motion.byParagraph = true
  const pathRaw = RECORD(raw.path)
  if (Array.isArray(pathRaw.keyframes)) {
    const keyframes: MotionKeyframe[] = []
    for (const candidate of pathRaw.keyframes) {
      const frame = RECORD(candidate)
      const at = numberOrUndefined(frame.at)
      if (at === undefined) continue
      const keyframe: MotionKeyframe = { at }
      for (const key of ['x', 'y', 'scale', 'rotate', 'opacity', 'blur'] as const) {
        const number = numberOrUndefined(frame[key])
        if (number !== undefined) keyframe[key] = number
      }
      if (isMotionEasing(frame.easing)) keyframe.easing = frame.easing
      keyframes.push(keyframe)
    }
    if (keyframes.length >= 2) {
      motion.path = { keyframes, ...startAndTrigger(pathRaw) }
      if (pathRaw.repeat === true) motion.path.repeat = true
      const period = numberOrUndefined(pathRaw.period)
      if (period !== undefined) motion.path.period = period
    }
  }
  return Object.keys(motion).length > 0 ? motion : undefined
}

export function normalizeSlideMotion(value: unknown): SlideMotion | undefined {
  const raw = RECORD(value)
  const motion: SlideMotion = {}
  if (isMotionDirection(raw.direction)) motion.direction = raw.direction
  if (isMotionEasing(raw.easing)) motion.easing = raw.easing
  return Object.keys(motion).length > 0 ? motion : undefined
}

export function normalizeMorphSpec(value: unknown): MorphSpec | undefined {
  const raw = RECORD(value)
  const spec: MorphSpec = {}
  if (isMotionEasing(raw.easing)) spec.easing = raw.easing
  const duration = numberOrUndefined(raw.duration)
  if (duration !== undefined && duration > 0) spec.duration = duration
  if (Array.isArray(raw.properties)) {
    const properties = raw.properties.filter((property): property is MorphProperty =>
      (MORPH_PROPERTIES as readonly string[]).includes(property))
    if (properties.length > 0) spec.properties = [...new Set(properties)]
  }
  return Object.keys(spec).length > 0 ? spec : undefined
}

export function normalizeKineticSpec(value: unknown): KineticSpec | undefined {
  const raw = RECORD(value)
  const spec: KineticSpec = {}
  if (isKineticMode(raw.mode)) spec.mode = raw.mode
  if (isSpringPreset(raw.spring)) spec.spring = raw.spring
  for (const key of ['delay', 'duration', 'stagger', 'distance'] as const) {
    const number = numberOrUndefined(raw[key])
    if (number !== undefined && number >= 0) spec[key] = number
  }
  return Object.keys(spec).length > 0 ? spec : undefined
}

export function normalizeGlassSpec(value: unknown): GlassSpec | undefined {
  const raw = RECORD(value)
  const spec: GlassSpec = {}
  const blur = numberOrUndefined(raw.blur)
  const opacity = numberOrUndefined(raw.opacity)
  const border = numberOrUndefined(raw.border)
  if (blur !== undefined && blur >= 0) spec.blur = blur
  if (opacity !== undefined && opacity >= 0 && opacity <= 1) spec.opacity = opacity
  if (border !== undefined && border >= 0) spec.border = border
  return Object.keys(spec).length > 0 ? spec : undefined
}

export function easingCurve(easing: MotionEasing | undefined): string {
  return EASING_CURVES[easing ?? 'out-expo'] ?? EASING_CURVES['out-expo']
}

/** Slide timeline length used by renderers and exported video. */
export function resolvedDuration(duration: number | undefined): number {
  return typeof duration === 'number' && Number.isFinite(duration) && duration >= MIN_SLIDE_DURATION
    ? duration
    : DEFAULT_SLIDE_DURATION
}

export interface MotionPreset {
  id: string
  use: string
  transition: SlideTransition
  duration: number
  direction?: MotionDirection
  easing?: MotionEasing
  recipe: string
}

/** Author-facing recipes returned by `vesp motion` and `vesp_motion`. */
export const MOTION_PRESETS: MotionPreset[] = [
  {
    id: 'cinematic-zoom', use: 'Reveal one important figure or object.', transition: 'zoom', duration: 1600,
    easing: 'out-expo', recipe: 'Scale hero in with entrance zoom; build the headline with words; float a secondary orbit.',
  },
  {
    id: 'morph-reveal', use: 'Carry an object into a new role.', transition: 'morph', duration: 1400,
    recipe: 'Repeat one morphId on adjacent slides; let the same object move and resize; keep copy still.',
  },
  {
    id: 'kinetic-statement', use: 'Land a short argument word by word.', transition: 'curtain', duration: 1800,
    easing: 'out-expo', recipe: 'Use entrance words with a 90-120 ms stagger; land a rule and attribution last.',
  },
  {
    id: 'parallax-depth', use: 'Add depth without decorative noise.', transition: 'depth', duration: 1500,
    direction: 'right', recipe: 'Layer three rings with spin, float, and repeatable path keyframes at different periods.',
  },
  {
    id: 'staggered-build', use: 'Walk an audience through ordered steps.', transition: 'push', duration: 1500,
    direction: 'right', recipe: 'Use slide-right entrances with 160-220 ms offsets on markers and proof lines.',
  },
  {
    id: 'ambient-card', use: 'Keep a product stage alive between beats.', transition: 'wipe', duration: 1400,
    recipe: 'Apply float or breathe with a 3200-4800 ms period and an amplitude under 24 px.',
  },
]

const MOTION_HINTS: Record<string, string> = {
  morph: 'Repeat a layoutId (canonical morphId) on adjacent slides. PowerPoint receives a native by-object Morph transition with a fade fallback.',
  zoom: 'Increase perceived scale as the new slide arrives. Pair with entrance zoom on the hero element.',
  curtain: 'Open the slide like a staged reveal. Pair with a delayed rule or attribution.',
  depth: 'Push from a shallow plane while layered elements drift at different periods.',
  words: 'Split text into words. Tune delay, duration, and stagger inside the slide duration.',
  chars: 'Split text into characters. Keep stagger low enough that the full line settles.',
  typewriter: 'Reveal characters in order with a small horizontal offset.',
  float: 'Loop a vertical sine wave. Use a 3200-4800 ms period and amplitude under 24 px.',
  orbit: 'Loop an elliptical path. Pair with a still headline so the motion reads as depth.',
  spring: 'A slight overshoot for markers and small accents. Avoid it on long body copy.',
  pulse: 'Native PowerPoint emphasis: briefly scales an object with an automatic reverse.',
  spin: 'Native PowerPoint emphasis: rotates a full turn around the object centre.',
  teeter: 'Native PowerPoint emphasis: rocks an object back and forth.',
  grow: 'Native PowerPoint emphasis: grows an object, then returns it to size.',
  'fly-out': 'Native PowerPoint exit: the object leaves toward an edge.',
  'on-click': 'Each effect waits for its own click, matching PowerPoint Animation Pane order.',
  'with-previous': 'Starts on the same click as the previous effect; use short delays for sync.',
  'after-previous': 'Chains automatically after the preceding effect finishes.',
  word: 'KineticText mode: one spring token per word, staggered by 90 ms by default.',
  char: 'KineticText mode: one spring token per visible character; keep the build inside the slide timeline.',
  line: 'KineticText mode: one spring token per line, staggered by 160 ms by default.',
  snappy: 'Spring preset with damping 0.45 and frequency 13. Quick, visible overshoot.',
  smooth: 'Spring preset with damping 0.8 and frequency 9. Softer settle for body copy.',
  camera: 'Slide-level <Camera x y zoom rotate> in authored canvas pixels. Interpolates between slides and projects to editable PowerPoint geometry in native mode.',
  glass: 'GlassCard or glass on a box/shape: browser backdrop blur and specular border; PowerPoint approximates with translucent fill and a white outline.',
}

/** Compact, deterministic reference shared by the CLI and MCP tools. */
export function motionReference(topic?: string): string {
  const key = topic?.trim().toLowerCase()
  if (!key) {
    return [
      'Vesp motion contract',
      `Transitions: ${SLIDE_TRANSITIONS.join(', ')}`,
      `Entrances: ${ENTRANCE_EFFECTS.join(', ')}`,
      `Emphasis: ${EMPHASIS_EFFECTS.join(', ')}`,
      `Exits: ${EXIT_EFFECTS.join(', ')}`,
      `Ambient: ${AMBIENT_EFFECTS.join(', ')}`,
      `Kinetic: ${KINETIC_MODES.join(', ')}; springs: ${Object.keys(SPRING_PRESETS).join(', ')}`,
      `Starts: ${MOTION_STARTS.join(', ')}`,
      `Easings: ${MOTION_EASINGS.join(', ')}`,
      `Directions: ${MOTION_DIRECTIONS.join(', ')}`,
      `Timeline: ${MIN_SLIDE_DURATION}-${MAX_SLIDE_DURATION} ms; default ${DEFAULT_SLIDE_DURATION} ms.`,
      'Slide: transition, duration, slideMotion: { direction, easing }, Camera: { x, y, zoom, rotate }.',
      'Element: layoutId (canonical morphId), morph: { easing, duration, properties }, motion: { entrance, emphasis, exit, path, ambient, byParagraph }, kinetic: { mode, spring, delay, duration, stagger, distance }, glass: { blur, opacity, border }.',
      'Every effect takes delay, duration, easing, start and trigger; omitted start defaults to after-previous in PowerPoint; entrance also takes distance, stagger, from.',
      'Presets: ' + MOTION_PRESETS.map((preset) => preset.id).join(', '),
      'PowerPoint: --mode native (editable), hybrid (60 fps video background), or auto (hybrid when needed).',
      'Ask about a transition, entrance, emphasis, exit, ambient effect, kinetic mode, spring, camera, glass, easing, start, or preset for details.',
    ].join('\n')
  }
  const preset = MOTION_PRESETS.find((item) => item.id === key)
  if (preset) {
    return [
      `${preset.id}: ${preset.use}`,
      `transition="${preset.transition}" duration={${preset.duration}}` +
        (preset.direction ? ` direction="${preset.direction}"` : '') +
        (preset.easing ? ` easing="${preset.easing}"` : ''),
      preset.recipe,
    ].join('\n')
  }
  const groups: Array<[string, readonly string[]]> = [
    ['Transition', SLIDE_TRANSITIONS], ['Entrance', ENTRANCE_EFFECTS],
    ['Emphasis', EMPHASIS_EFFECTS], ['Exit', EXIT_EFFECTS],
    ['Ambient', AMBIENT_EFFECTS], ['Kinetic', KINETIC_MODES],
    ['Spring', Object.keys(SPRING_PRESETS)], ['Start', MOTION_STARTS],
    ['Easing', MOTION_EASINGS], ['Direction', MOTION_DIRECTIONS],
    ['Contract', ['camera', 'glass']],
  ]
  for (const [label, values] of groups) {
    const match = values.find((value) => value === key)
    if (match) return `${label} "${match}". ${MOTION_HINTS[match] ?? 'Apply it through the contract-owned motion fields and keep the slide deterministic.'}`
  }
  return `Unknown motion topic "${topic}". Run vesp motion for the full vocabulary.`
}
