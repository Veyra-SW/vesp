import fs from 'node:fs'
import path from 'node:path'
import { loadDeck } from '../contract/loader.js'
import { DeckLoadError } from '../contract/errors.js'
import { CANVAS, GRID_SIZE, SAFE_MARGIN } from '../contract/types.js'
import type { DeckDefinition, ElementDefinition, LintFinding, LintReport, SlideDefinition, TextElement } from '../contract/types.js'
import {
  AMBIENT_EFFECTS, DEFAULT_SLIDE_DURATION, EMPHASIS_EFFECTS, ENTRANCE_EFFECTS,
  EXIT_EFFECTS, KINETIC_MODES, MAX_SLIDE_DURATION, MIN_SLIDE_DURATION, MOTION_DIRECTIONS,
  MOTION_EASINGS, MOTION_STARTS, SLIDE_TRANSITIONS, SPRING_PRESETS, isSpringPreset,
} from '../contract/motion.js'
import { isPaletteColor, parseOklch } from './colors.js'

const WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu
const VALID_TYPES = new Set(['text', 'box', 'shape', 'image'])
const VALID_MODES = new Set(['obsidian', 'warm-paper', 'studio-light'])
const PALETTE_KEYS = ['dominant', 'secondary', 'accent', 'ink', 'muted'] as const
const TRANSITION_SET = new Set<string>(SLIDE_TRANSITIONS)
const KINETIC_SET = new Set<string>(KINETIC_MODES)
const ENTRANCE_SET = new Set<string>(ENTRANCE_EFFECTS)
const EMPHASIS_SET = new Set<string>(EMPHASIS_EFFECTS)
const EXIT_SET = new Set<string>(EXIT_EFFECTS)
const AMBIENT_SET = new Set<string>(AMBIENT_EFFECTS)
const START_SET = new Set<string>(MOTION_STARTS)
const EASING_SET = new Set<string>(MOTION_EASINGS)
const DIRECTION_SET = new Set<string>(MOTION_DIRECTIONS)

type AddFinding = (
  severity: 'error' | 'warning',
  ruleId: string,
  slide: number,
  elementId: string,
  message: string,
  fix: string,
) => void

interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

function words(value: string): string[] {
  return value.match(WORD) ?? []
}

function normalizedCopy(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function estimatedTextHeight(element: TextElement): number {
  const fontPx = (element.fontSize ?? 0) * 2
  const lineSpacing = element.lineSpacing ?? 1.08
  if (fontPx <= 0 || !Number.isFinite(element.width) || element.width <= 0) return 0
  const lines = element.text.split(/\r?\n/).reduce((total, line) => {
    const units = Array.from(line).reduce((width, character) => {
      if (/\s/u.test(character)) return width + 0.3
      if (/\p{P}/u.test(character)) return width + 0.28
      return width + 0.54
    }, 0)
    return total + Math.max(1, Math.ceil((units * fontPx) / element.width))
  }, 0)
  return Math.ceil(lines * fontPx * lineSpacing)
}

function textOf(element: ElementDefinition): element is TextElement {
  return element.type === 'text'
}

function messageText(value: string): string {
  return JSON.stringify(value)
}

function textFix(element: TextElement, value: string): string {
  return `Replace the content of <Text id="${element.id}"> with {${messageText(value)}}.`
}

function nearestGrid(value: number): number {
  return Math.round(value / GRID_SIZE) * GRID_SIZE
}

function visualBounds(element: ElementDefinition): Bounds {
  const x = element.x
  const y = element.y
  const width = element.width
  const height = element.height
  const radians = ((element.rotate ?? 0) * Math.PI) / 180
  if (!radians) return { x, y, width, height }
  const rotatedWidth = Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians))
  const rotatedHeight = Math.abs(width * Math.sin(radians)) + Math.abs(height * Math.cos(radians))
  return {
    x: x + (width - rotatedWidth) / 2,
    y: y + (height - rotatedHeight) / 2,
    width: rotatedWidth,
    height: rotatedHeight,
  }
}

function intersects(a: Bounds, b: Bounds): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}

function geometryFix(element: ElementDefinition, values: Bounds): string {
  const rounded = {
    x: nearestGrid(values.x),
    y: nearestGrid(values.y),
    width: Math.max(GRID_SIZE, nearestGrid(values.width)),
    height: Math.max(GRID_SIZE, nearestGrid(values.height)),
  }
  return `Set x={${rounded.x}} y={${rounded.y}} width={${rounded.width}} height={${rounded.height}} on element "${element.id}".`
}

function safeGeometry(element: ElementDefinition): Bounds {
  const width = Math.min(CANVAS.width - SAFE_MARGIN * 2, Math.max(GRID_SIZE, nearestGrid(element.width)))
  const height = Math.min(CANVAS.height - SAFE_MARGIN * 2, Math.max(GRID_SIZE, nearestGrid(element.height)))
  const x = Math.min(CANVAS.width - SAFE_MARGIN - width, Math.max(SAFE_MARGIN, nearestGrid(element.x)))
  const y = Math.min(CANVAS.height - SAFE_MARGIN - height, Math.max(SAFE_MARGIN, nearestGrid(element.y)))
  return { x, y, width, height }
}

function freePosition(element: ElementDefinition, others: ElementDefinition[]): { x: number; y: number } | undefined {
  const width = Math.min(CANVAS.width - SAFE_MARGIN * 2, Math.max(GRID_SIZE, nearestGrid(element.width)))
  const height = Math.min(CANVAS.height - SAFE_MARGIN * 2, Math.max(GRID_SIZE, nearestGrid(element.height)))
  const candidates: Array<{ x: number; y: number; distance: number }> = []
  for (let y = SAFE_MARGIN; y <= CANVAS.height - SAFE_MARGIN - height; y += GRID_SIZE) {
    for (let x = SAFE_MARGIN; x <= CANVAS.width - SAFE_MARGIN - width; x += GRID_SIZE) {
      const candidate = { x, y, width, height }
      if (others.some((other) => !other.background && intersects(candidate, visualBounds(other)))) continue
      candidates.push({ x, y, distance: Math.abs(x - element.x) + Math.abs(y - element.y) })
    }
  }
  candidates.sort((a, b) => a.distance - b.distance || a.y - b.y || a.x - b.x)
  return candidates[0]
}

function entranceDisplacement(effect: string, distance: number): { x: number; y: number } {
  switch (effect) {
    case 'rise': case 'slide-up': return { x: 0, y: distance }
    case 'fall': case 'slide-down': return { x: 0, y: -distance }
    case 'slide-left': return { x: -distance, y: 0 }
    case 'slide-right': return { x: distance, y: 0 }
    case 'drift': return { x: -distance, y: distance * 0.5 }
    case 'zoom': case 'blur': case 'flip': return { x: distance * 0.25, y: distance * 0.25 }
    default: return { x: 0, y: 0 }
  }
}

/** Spring typography is contract-owned; mirror the engine's timing budget. */
function checkKinetic(
  element: ElementDefinition,
  slideNumber: number,
  slideDuration: number,
  add: AddFinding,
): void {
  if (element.type !== 'text' || !element.kinetic) return
  const kinetic = element.kinetic
  const elementId = element.id ?? '$element'
  if (kinetic.mode !== undefined && !KINETIC_SET.has(kinetic.mode)) {
    add('error', 'motion/kinetic-mode', slideNumber, elementId, `Unknown kinetic mode "${kinetic.mode}".`, `Set mode to one of: ${KINETIC_MODES.join(', ')}.`)
  }
  if (kinetic.spring !== undefined && !isSpringPreset(kinetic.spring)) {
    add('error', 'motion/kinetic-spring', slideNumber, elementId, `Unknown spring preset "${kinetic.spring}".`, `Set spring to one of: ${Object.keys(SPRING_PRESETS).join(', ')}.`)
  }
  for (const key of ['delay', 'duration', 'stagger', 'distance'] as const) {
    const value = kinetic[key]
    if (value === undefined) continue
    if (!Number.isFinite(value) || value < 0) {
      add('error', 'motion/timing', slideNumber, elementId, `Kinetic ${key} must be a non-negative finite number.`, `Set ${key}={0} or a positive value on element "${elementId}".`)
    }
  }
  const mode = kinetic.mode ?? 'word'
  const duration = kinetic.duration ?? 620
  const stagger = kinetic.stagger ?? (mode === 'line' ? 160 : 90)
  const tokens = mode === 'char'
    ? Array.from(element.text.replace(/\s/gu, '')).length
    : mode === 'line'
      ? element.text.split(/\r?\n/u).filter((line) => line.length > 0).length
      : words(element.text).length
  const total = (kinetic.delay ?? 0) + stagger * Math.max(0, tokens - 1) + duration
  if (total > slideDuration) {
    add('warning', 'motion/kinetic-budget', slideNumber, elementId, `The ${mode} spring build on "${elementId}" needs about ${Math.ceil(total)} ms.`, `Reduce stagger to ${Math.max(0, Math.floor((slideDuration - (kinetic.delay ?? 0) - duration) / Math.max(1, tokens - 1)))} ms or increase the slide duration.`)
  }
}

function checkElementMotion(
  element: ElementDefinition,
  slideNumber: number,
  slideDuration: number,
  validIds: Set<string>,
  add: AddFinding,
): void {
  const motion = element.motion
  if (!motion) return
  const elementId = element.id ?? '$element'
  const envelope = { left: 0, right: 0, top: 0, bottom: 0 }
  const checkStart = (label: string, effect: { start?: string; trigger?: string }) => {
    if (effect.start !== undefined && !START_SET.has(effect.start)) {
      add('error', 'motion/start', slideNumber, elementId, `Unknown ${label} start "${effect.start}".`, `Set start to one of: ${MOTION_STARTS.join(', ')}.`)
    }
    if (effect.trigger !== undefined && !validIds.has(effect.trigger)) {
      add('error', 'motion/trigger', slideNumber, elementId, `The ${label} trigger "${effect.trigger}" is not an element on this slide.`, `Set trigger to the id of a click target on slide ${slideNumber}, or remove it.`)
    }
  }
  const track = (x: number, y: number) => {
    envelope.left = Math.min(envelope.left, x)
    envelope.right = Math.max(envelope.right, x)
    envelope.top = Math.min(envelope.top, y)
    envelope.bottom = Math.max(envelope.bottom, y)
  }

  if (motion.entrance) {
    const entrance = motion.entrance
    checkStart('entrance', entrance)
    if (!ENTRANCE_SET.has(entrance.effect)) {
      add('error', 'motion/entrance-effect', slideNumber, elementId, `Unknown entrance effect "${entrance.effect}".`, `Set effect to one of: ${ENTRANCE_EFFECTS.join(', ')}.`)
    }
    if (entrance.easing !== undefined && !EASING_SET.has(entrance.easing)) {
      add('error', 'motion/easing', slideNumber, elementId, `Unknown entrance easing "${entrance.easing}".`, `Set easing to one of: ${MOTION_EASINGS.join(', ')}.`)
    }
    const timings: Array<[string, number | undefined]> = [
      ['delay', entrance.delay], ['duration', entrance.duration],
      ['distance', entrance.distance], ['stagger', entrance.stagger],
    ]
    for (const [key, value] of timings) {
      if (value === undefined) continue
      if (!Number.isFinite(value) || value < 0) {
        add('error', 'motion/timing', slideNumber, elementId, `Entrance ${key} must be a non-negative finite number.`, `Set ${key}={0} or a positive value on element "${elementId}".`)
      }
    }
    const duration = entrance.duration ?? 620
    const delay = entrance.delay ?? 0
    if (duration > 0 && delay + duration > slideDuration) {
      add('warning', 'motion/timing', slideNumber, elementId, `The entrance on "${elementId}" ends after the ${slideDuration} ms slide timeline.`, `Increase the slide duration to ${Math.ceil(delay + duration)} ms or reduce the entrance delay/duration.`)
    }
    const distance = entrance.distance ?? 48
    const displacement = entranceDisplacement(entrance.effect, distance)
    track(displacement.x, displacement.y)
    if (entrance.from) track(entrance.from.x ?? 0, entrance.from.y ?? 0)
    const splitBuild = motion.byParagraph === true || ['words', 'chars', 'typewriter'].includes(entrance.effect)
    if (splitBuild && (entrance.stagger ?? 0) > 0 && element.type === 'text') {
      const units = motion.byParagraph === true
        ? Math.max(1, element.text.split(/\r?\n/).length)
        : entrance.effect === 'chars' ? Array.from(element.text).length : words(element.text).length
      const total = delay + (entrance.stagger ?? 0) * Math.max(0, units - 1) + duration
      if (total > slideDuration) {
        const buildName = motion.byParagraph === true ? 'paragraph' : entrance.effect
        add('warning', 'motion/stagger', slideNumber, elementId, `The ${buildName} build on "${elementId}" needs about ${Math.ceil(total)} ms.`, `Reduce stagger to ${Math.max(0, Math.floor((slideDuration - delay - duration) / Math.max(1, units - 1)))} ms or increase the slide duration.`)
      }
    }
  }

  if (motion.path) {
    const path = motion.path
    checkStart('path', path)

    if (path.keyframes.length < 2) {
      add('error', 'motion/keyframes', slideNumber, elementId, `A motion path needs at least two keyframes on "${elementId}".`, 'Add a start and end keyframe with increasing at values from 0 to 1.')
    }
    let previous = -1
    for (const frame of path.keyframes) {
      if (!Number.isFinite(frame.at) || frame.at < 0 || frame.at > 1 || frame.at <= previous) {
        add('error', 'motion/keyframes', slideNumber, elementId, `Keyframe "at" must be a value from 0 to 1 that increases on every step.`, 'Set at={0} on the first keyframe and at={1} on the last, with ascending values between.')
      }
      previous = frame.at
      for (const key of ['x', 'y', 'scale', 'rotate', 'opacity', 'blur'] as const) {
        const value = frame[key]
        if (value === undefined) continue
        if (!Number.isFinite(value)) {
          add('error', 'motion/keyframes', slideNumber, elementId, `Keyframe ${key} must be a finite number on "${elementId}".`, `Remove ${key} from the keyframe or replace it with a finite value.`)
        }
      }
      if (frame.scale !== undefined && frame.scale <= 0) {
        add('error', 'motion/keyframes', slideNumber, elementId, `Keyframe scale must be greater than zero on "${elementId}".`, 'Set scale={1} for no scaling or a positive factor such as scale={1.2}.')
      }
      if (frame.opacity !== undefined && (frame.opacity < 0 || frame.opacity > 1)) {
        add('error', 'motion/keyframes', slideNumber, elementId, `Keyframe opacity must be between 0 and 1 on "${elementId}".`, 'Set opacity={0} for hidden or opacity={1} for visible.')
      }
      if (frame.easing !== undefined && !EASING_SET.has(frame.easing)) {
        add('error', 'motion/easing', slideNumber, elementId, `Unknown keyframe easing "${frame.easing}".`, `Set easing to one of: ${MOTION_EASINGS.join(', ')}.`)
      }
      track(frame.x ?? 0, frame.y ?? 0)
    }
    if (path.repeat && path.period !== undefined && (!Number.isFinite(path.period) || path.period < MIN_SLIDE_DURATION)) {
      add('error', 'motion/path-period', slideNumber, elementId, `A repeating path period must be at least ${MIN_SLIDE_DURATION} ms.`, `Set period={${DEFAULT_SLIDE_DURATION}} on the path.`)
    }
  }

  if (motion.emphasis) {
    const emphasis = motion.emphasis
    checkStart('emphasis', emphasis)
    if (!EMPHASIS_SET.has(emphasis.effect)) {
      add('error', 'motion/emphasis-effect', slideNumber, elementId, `Unknown emphasis effect "${emphasis.effect}".`, `Set effect to one of: ${EMPHASIS_EFFECTS.join(', ')}.`)
    }
    if (emphasis.easing !== undefined && !EASING_SET.has(emphasis.easing)) {
      add('error', 'motion/easing', slideNumber, elementId, `Unknown emphasis easing "${emphasis.easing}".`, `Set easing to one of: ${MOTION_EASINGS.join(', ')}.`)
    }
    const duration = emphasis.duration ?? 600
    const delay = emphasis.delay ?? 0
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(delay) || delay < 0) {
      add('error', 'motion/timing', slideNumber, elementId, `Emphasis timing must be finite, with a positive duration and non-negative delay.`, `Set delay={0} and duration={600} on the emphasis effect of "${elementId}".`)
    } else if (emphasis.repeat !== 'indefinite' && delay + duration > slideDuration) {
      add('warning', 'motion/timing', slideNumber, elementId, `The emphasis on "${elementId}" ends after the ${slideDuration} ms slide timeline.`, `Increase the slide duration to ${Math.ceil(delay + duration)} ms or reduce the emphasis timing.`)
    }
  }

  if (motion.exit) {
    const exit = motion.exit
    checkStart('exit', exit)
    if (!EXIT_SET.has(exit.effect)) {
      add('error', 'motion/exit-effect', slideNumber, elementId, `Unknown exit effect "${exit.effect}".`, `Set effect to one of: ${EXIT_EFFECTS.join(', ')}.`)
    }
    if (exit.direction !== undefined && !DIRECTION_SET.has(exit.direction)) {
      add('error', 'motion/direction', slideNumber, elementId, `Unknown exit direction "${exit.direction}".`, `Set direction to one of: ${MOTION_DIRECTIONS.join(', ')}.`)
    }
    if (exit.easing !== undefined && !EASING_SET.has(exit.easing)) {
      add('error', 'motion/easing', slideNumber, elementId, `Unknown exit easing "${exit.easing}".`, `Set easing to one of: ${MOTION_EASINGS.join(', ')}.`)
    }
    const duration = exit.duration ?? 500
    const delay = exit.delay ?? 0
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(delay) || delay < 0) {
      add('error', 'motion/timing', slideNumber, elementId, `Exit timing must be finite, with a positive duration and non-negative delay.`, `Set delay={0} and duration={500} on the exit effect of "${elementId}".`)
    } else if (delay + duration > slideDuration) {
      add('warning', 'motion/timing', slideNumber, elementId, `The exit on "${elementId}" ends after the ${slideDuration} ms slide timeline.`, `Increase the slide duration to ${Math.ceil(delay + duration)} ms or reduce the exit timing.`)
    }
    if (exit.effect === 'fly-out') {
      const direction = exit.direction ?? 'right'
      track(direction === 'left' ? -48 : direction === 'right' ? 48 : 0, direction === 'up' ? -48 : direction === 'down' ? 48 : 0)
    }
  }

  if (motion.byParagraph === true && element.type !== 'text') {
    add('error', 'motion/by-paragraph', slideNumber, elementId, 'Paragraph builds require a text element.', 'Set byParagraph on a <Text> element, or remove it.')
  }

  if (motion.ambient) {
    const ambient = motion.ambient
    if (!AMBIENT_SET.has(ambient.effect)) {
      add('error', 'motion/ambient-effect', slideNumber, elementId, `Unknown ambient effect "${ambient.effect}".`, `Set effect to one of: ${AMBIENT_EFFECTS.join(', ')}.`)
    }
    if (ambient.easing !== undefined && !EASING_SET.has(ambient.easing)) {
      add('error', 'motion/easing', slideNumber, elementId, `Unknown ambient easing "${ambient.easing}".`, `Set easing to one of: ${MOTION_EASINGS.join(', ')}.`)
    }
    if (ambient.period !== undefined && (!Number.isFinite(ambient.period) || ambient.period < MIN_SLIDE_DURATION)) {
      add('error', 'motion/timing', slideNumber, elementId, `Ambient period must be at least ${MIN_SLIDE_DURATION} ms.`, `Set period={${DEFAULT_SLIDE_DURATION}} on the ambient effect.`)
    }
    const amplitude = ambient.amplitude ?? 24
    if (ambient.effect === 'float') track(0, -amplitude)
    else if (ambient.effect === 'orbit') track(amplitude, amplitude * 0.45)
  }

  if (!element.background && (envelope.left || envelope.right || envelope.top || envelope.bottom)) {
    const bounds = visualBounds(element)
    const left = bounds.x + envelope.left
    const top = bounds.y + envelope.top
    const right = bounds.x + bounds.width + envelope.right
    const bottom = bounds.y + bounds.height + envelope.bottom
    if (left < SAFE_MARGIN || top < SAFE_MARGIN || right > CANVAS.width - SAFE_MARGIN || bottom > CANVAS.height - SAFE_MARGIN) {
      add('warning', 'motion/safe-margin', slideNumber, elementId, `Motion on "${elementId}" travels outside the ${SAFE_MARGIN} px safe margin.`, `Reduce the entrance distance or ambient amplitude, or move "${elementId}" further inside the canvas.`)
    }
  }
}

function makeReport(file: string, slides: number, errors: LintFinding[], warnings: LintFinding[]): LintReport {
  return {
    ok: errors.length === 0,
    file,
    summary: { slides, errors: errors.length, warnings: warnings.length },
    errors,
    warnings,
  }
}

export function checkDeck(deck: DeckDefinition, file = path.resolve('deck.tsx')): LintReport {
  const absoluteFile = path.resolve(file)
  const errors: LintFinding[] = []
  const warnings: LintFinding[] = []
  const morphUse = new Map<string, Array<{ slide: number; element: ElementDefinition }>>()
  const add = (
    severity: 'error' | 'warning',
    ruleId: string,
    slide: number,
    elementId: string,
    message: string,
    fix: string,
  ) => {
    const finding: LintFinding = { ruleId, severity, file: absoluteFile, slide, elementId, message, fix }
    ;(severity === 'error' ? errors : warnings).push(finding)
  }

  if (!VALID_MODES.has(deck.theme.mode)) {
    add('error', 'palette/theme-mode', 1, '$theme', `Unknown theme mode "${deck.theme.mode}".`, 'Set theme.mode to "obsidian", "warm-paper", or "studio-light".')
  }
  if (deck.title.includes('—')) {
    add('error', 'copy/no-em-dash', 1, '$deck-title', 'Deck title contains an em dash.', `Set the deck title to ${messageText(deck.title.replace(/\s*—\s*/g, ': '))}.`)
  }

  for (const key of PALETTE_KEYS) {
    const value = deck.theme.palette[key]
    if (!parseOklch(value)) {
      add('error', 'palette/oklch-required', 1, `$theme.palette.${key}`, `Palette token ${key} must use valid OKLCH syntax.`, `Set palette.${key} to a value such as "oklch(16% 0.018 262)".`)
    }
  }

  const usage = deck.theme.palette.usage
  if (usage.dominant !== 60 || usage.secondary !== 30 || usage.accent !== 10) {
    add('error', 'palette/60-30-10', 1, '$theme', `Palette usage is ${usage.dominant}/${usage.secondary}/${usage.accent}; Vesp requires 60/30/10.`, 'Set usage to { dominant: 60, secondary: 30, accent: 10 }.')
  }

  const dominant = parseOklch(deck.theme.palette.dominant)
  const secondary = parseOklch(deck.theme.palette.secondary)
  if (dominant) {
    const validGround = deck.theme.mode === 'obsidian'
      ? dominant.l <= 0.42
      : deck.theme.mode === 'warm-paper'
        ? dominant.l >= 0.82
        : dominant.l >= 0.88
    if (!validGround) {
      const range = deck.theme.mode === 'obsidian' ? 'at or below 42%' : deck.theme.mode === 'warm-paper' ? 'at or above 82%' : 'at or above 88%'
      add('error', 'palette/theme-ground', 1, '$theme.palette.dominant', `The dominant OKLCH lightness does not fit the ${deck.theme.mode} ground.`, `Adjust palette.dominant to ${range} lightness for ${deck.theme.mode}.`)
    }
  }
  if (dominant && secondary) {
    const hueDelta = Math.abs(dominant.h - secondary.h)
    const hueDistance = Math.min(hueDelta, 360 - hueDelta)
    if (Math.abs(dominant.l - secondary.l) > 0.18 || hueDistance > 45) {
      add('error', 'palette/theme-cohesion', 1, '$theme.palette.secondary', 'The secondary ground is too far from the dominant OKLCH hue or lightness.', 'Keep palette.secondary within 18 lightness points and 45 hue degrees of palette.dominant.')
    }
  }

  const paletteValues = PALETTE_KEYS.map((key) => deck.theme.palette[key].trim().toLowerCase())
  if (new Set(paletteValues).size !== paletteValues.length) {
    add('error', 'palette/single-accent', 1, '$theme.palette.accent', 'The accent must be a single color distinct from the other palette roles.', 'Keep one distinct palette.accent value and use semantic palette tokens on elements.')
  }

  if (deck.slides.length === 0) {
    add('error', 'contract/no-slides', 1, '$deck', 'The deck has no slides.', 'Add at least one <Slide id="opening" title="Opening"> to the <Deck>.')
  }

  const seenSlideIds = new Set<string>()
  deck.slides.forEach((slide, slideIndex) => {
    const slideNumber = slideIndex + 1
    if (!slide.id.trim()) add('error', 'contract/slide-id', slideNumber, '$slide', 'Slide ID is empty.', `Set id="slide-${slideNumber}" on this <Slide>.`)
    if (seenSlideIds.has(slide.id)) add('error', 'contract/slide-id-unique', slideNumber, slide.id, `Slide ID "${slide.id}" is repeated.`, `Give this <Slide> a unique id such as "slide-${slideNumber}".`)
    seenSlideIds.add(slide.id)
    if (!slide.title.trim()) add('error', 'copy/title-required', slideNumber, '$slide-title', 'Slide title is empty.', `Set a visible title of at most 8 words on slide ${slideNumber}.`)

    if (slide.transition !== undefined && !TRANSITION_SET.has(slide.transition)) {
      add('error', 'motion/transition', slideNumber, '$slide', `Unknown slide transition "${slide.transition}".`, `Set transition to one of: ${SLIDE_TRANSITIONS.join(', ')}.`)
    }
    const slideDuration = slide.duration ?? DEFAULT_SLIDE_DURATION
    if (slide.duration !== undefined && (!Number.isFinite(slide.duration) || slide.duration < MIN_SLIDE_DURATION || slide.duration > MAX_SLIDE_DURATION)) {
      add('error', 'motion/duration', slideNumber, '$slide', `Slide duration must be between ${MIN_SLIDE_DURATION} and ${MAX_SLIDE_DURATION} ms.`, `Set duration={${DEFAULT_SLIDE_DURATION}} on slide ${slideNumber}.`)
    }
    if (slide.slideMotion?.direction && !DIRECTION_SET.has(slide.slideMotion.direction)) {
      add('error', 'motion/slide-direction', slideNumber, '$slide', `Unknown transition direction "${slide.slideMotion.direction}".`, `Set direction to one of: ${MOTION_DIRECTIONS.join(', ')}.`)
    }
    if (slide.slideMotion?.easing && !EASING_SET.has(slide.slideMotion.easing)) {
      add('error', 'motion/easing', slideNumber, '$slide', `Unknown slide easing "${slide.slideMotion.easing}".`, `Set easing to one of: ${MOTION_EASINGS.join(', ')}.`)
    }
    if (slide.camera) {
      for (const key of ['x', 'y', 'zoom', 'rotate'] as const) {
        const value = slide.camera[key]
        if (value === undefined) continue
        const valid = Number.isFinite(value) && (key !== 'zoom' || value > 0)
        if (!valid) {
          add('error', 'motion/camera', slideNumber, '$slide', `Camera ${key} must be finite${key === 'zoom' ? ' and greater than zero' : ''}.`, `Set ${key}={${key === 'zoom' ? 1 : 0}} in the <Camera> directive on slide ${slideNumber}.`)
        }
      }
    }

    const titleElements = slide.elements.filter((element): element is TextElement => textOf(element) && element.role === 'title')
    const titleElement = titleElements[0]
    for (const element of titleElements) {
      const titleWordCount = words(element.text).length
      if (titleWordCount > 8) {
        const shortened = words(element.text).slice(0, 8).join(' ')
        add('error', 'copy/title-word-limit', slideNumber, element.id ?? '$slide-title', `Slide title has ${titleWordCount} words; the maximum is 8.`, textFix(element, shortened))
      }
    }
    if (slide.title.trim() && (!titleElement || normalizedCopy(slide.title) !== normalizedCopy(titleElement.text))) {
      const titleWordCount = words(slide.title).length
      if (titleWordCount > 8) {
        const shortened = words(slide.title).slice(0, 8).join(' ')
        add('error', 'copy/title-word-limit', slideNumber, '$slide-title', `Slide title has ${titleWordCount} words; the maximum is 8.`, `Set slide ${slideNumber} title to ${messageText(shortened)}.`)
      }
    }

    const visibleText = slide.elements.filter(textOf)
    for (const element of visibleText) {
      if (element.text.includes('—')) {
        const replacement = element.text.replace(/\s*—\s*/g, ': ')
        add('error', 'copy/no-em-dash', slideNumber, element.id ?? '$text', 'Visible copy contains an em dash.', textFix(element, replacement))
      }
      const minimum = element.role === 'title' ? 44 : 24
      const size = element.fontSize ?? Number.NaN
      if (!Number.isFinite(size) || size < minimum) {
        add('error', 'type/minimum-size', slideNumber, element.id ?? '$text', `${element.role === 'title' ? 'Title' : 'Body'} text is ${Number.isFinite(size) ? `${size} pt` : 'missing a font size'}; the minimum is ${minimum} pt.`, `Set fontSize={${minimum}} on <Text id="${element.id}">.`)
      }
      const requiredHeight = estimatedTextHeight(element)
      if (requiredHeight > 0 && Number.isFinite(element.height) && requiredHeight > element.height + GRID_SIZE) {
        const suggestedHeight = nearestGrid(requiredHeight)
        add('error', 'type/text-fit', slideNumber, element.id ?? '$text', `Text needs about ${requiredHeight} px of height at ${size} pt, but its box is ${element.height} px.`, `Set height={${suggestedHeight}} on <Text id="${element.id}"> so every estimated line is visible.`)
      }
    }

    if (slide.title.includes('—') && (!titleElement || normalizedCopy(slide.title) !== normalizedCopy(titleElement.text))) {
      add('error', 'copy/no-em-dash', slideNumber, '$slide-title', 'Slide title contains an em dash.', `Set slide ${slideNumber} title to ${messageText(slide.title.replace(/\s*—\s*/g, ': '))}.`)
    }

    let slideWordCount = visibleText
      .filter((element) => element.role !== 'data-label' && element.role !== 'code' && !element.excludeFromWordCount)
      .reduce((count, element) => count + words(element.text).length, 0)
    if (slide.title.trim() && (!titleElement || normalizedCopy(slide.title) !== normalizedCopy(titleElement.text))) slideWordCount += words(slide.title).length
    if (slideWordCount > 35) {
      const excess = slideWordCount - 35
      const candidates = visibleText
        .filter((element) => element.role !== 'data-label' && element.role !== 'code' && !element.excludeFromWordCount)
        .sort((a, b) => words(b.text).length - words(a.text).length)
      const target = candidates[0]
      let fix = `Remove or shorten at least ${excess} words from slide ${slideNumber}; the maximum is 35.`
      if (target) {
        const targetWords = words(target.text)
        const keep = Math.max(0, targetWords.length - excess)
        fix = textFix(target, targetWords.slice(0, keep).join(' '))
      }
      add('error', 'copy/slide-word-limit', slideNumber, target?.id ?? '$slide-copy', `Slide has ${slideWordCount} visible words; the maximum is 35.`, fix)
    }

    const background = slide.backgroundColor ?? 'dominant'
    if (!isPaletteColor(background, deck.theme)) {
      add('error', 'palette/unapproved-color', slideNumber, '$slide-background', `Slide background "${background}" is outside the declared palette.`, 'Set backgroundColor to "dominant" or "secondary".')
    } else if (background !== 'dominant' && background !== 'secondary') {
      add('error', 'palette/background-role', slideNumber, '$slide-background', 'Slide backgrounds use the dominant or secondary ground; the accent is reserved for emphasis.', 'Set backgroundColor="dominant" or backgroundColor="secondary".')
    }

    const validGeometry: ElementDefinition[] = []
    const elementIds = new Set(slide.elements.map((element) => element.id).filter((id): id is string => Boolean(id)))
    slide.elements.forEach((element, elementIndex) => {
      const elementId = element.id ?? `${element.type}-${elementIndex + 1}`
      if (!VALID_TYPES.has(element.type)) {
        add('error', 'contract/unknown-element', slideNumber, elementId, `Unsupported element type "${element.type}".`, 'Use <Text>, <Box>, <Shape>, or <Image>.')
        return
      }

      if (element.morphId) {
        const used = morphUse.get(element.morphId) ?? []
        if (used.some((item) => item.slide === slideNumber)) {
          add('warning', 'morph/duplicate-on-slide', slideNumber, elementId, `morphId "${element.morphId}" is duplicated on this slide.`, `Give this element a unique morphId or remove morphId="${element.morphId}".`)
        }
        used.push({ slide: slideNumber, element })
        morphUse.set(element.morphId, used)
      }

      if (element.morph) {
        if (!element.morphId) {
          add('error', 'morph/missing-layout-id', slideNumber, elementId, 'Morph tuning requires a shared layoutId on this element.', `Set layoutId="shared-key" (or morphId="shared-key") on element "${elementId}".`)
        }
        if (element.morph.easing !== undefined && !EASING_SET.has(element.morph.easing)) {
          add('error', 'motion/easing', slideNumber, elementId, `Unknown Morph easing "${element.morph.easing}".`, `Set easing to one of: ${MOTION_EASINGS.join(', ')}.`)
        }
        const duration = element.morph.duration
        if (duration !== undefined && (!Number.isFinite(duration) || duration <= 0)) {
          add('error', 'motion/timing', slideNumber, elementId, 'Morph duration must be a positive finite number.', `Set duration={${DEFAULT_SLIDE_DURATION}} on the morph spec.`)
        } else if (duration !== undefined && duration > slideDuration) {
          add('warning', 'motion/timing', slideNumber, elementId, `The Morph flight on "${elementId}" ends after the ${slideDuration} ms slide timeline.`, `Increase the slide duration to ${Math.ceil(duration)} ms or reduce the morph duration.`)
        }
      }

      for (const key of ['color', 'fill', 'stroke'] as const) {
        const value = (element as unknown as Record<string, unknown>)[key]
        if (typeof value !== 'string' || value === 'transparent') continue
        if (!isPaletteColor(value, deck.theme)) {
          add('error', 'palette/unapproved-color', slideNumber, elementId, `${key} "${value}" is not one of the declared OKLCH palette roles.`, `Set ${key}="ink", "muted", "accent", "secondary", or "dominant" on element "${elementId}".`)
        }
      }

      if (element.type === 'image') {
        const src = element.src.trim()
        if (/^(?:https?:)?\/\//i.test(src)) {
          add('error', 'assets/local-only', slideNumber, elementId, 'Remote images make preview and export nondeterministic.', 'Download the image into the project and set src to a local relative path.')
        } else if (src && !src.startsWith('data:') && !fs.existsSync(path.resolve(path.dirname(absoluteFile), src))) {
          add('error', 'assets/missing-image', slideNumber, elementId, `Local image "${src}" does not exist.`, `Add the image next to the deck or update src to an existing local file.`)
        }
      }

      const values = [element.x, element.y, element.width, element.height]
      if (values.some((value) => !Number.isFinite(value)) || element.width <= 0 || element.height <= 0) {
        add('error', 'layout/geometry-valid', slideNumber, elementId, 'Element geometry must use finite x/y coordinates and positive width/height.', geometryFix(element, { x: 128, y: 128, width: 320, height: 96 }))
        return
      }
      validGeometry.push(element)
      checkElementMotion(element, slideNumber, slideDuration, elementIds, add)
      checkKinetic(element, slideNumber, slideDuration, add)

      if (!element.background) {
        const offGrid = values.some((value) => Math.abs(value / GRID_SIZE - Math.round(value / GRID_SIZE)) > 1e-8)
        if (offGrid) {
          add('error', 'layout/spacing-grid', slideNumber, elementId, 'Element geometry is not aligned to the 8 px grid.', geometryFix(element, element))
        }

        const bounds = visualBounds(element)
        if (
          bounds.x < SAFE_MARGIN || bounds.y < SAFE_MARGIN ||
          bounds.x + bounds.width > CANVAS.width - SAFE_MARGIN ||
          bounds.y + bounds.height > CANVAS.height - SAFE_MARGIN
        ) {
          const safe = safeGeometry(element)
          add('error', 'layout/safe-margin', slideNumber, elementId, `Element exceeds the ${SAFE_MARGIN} px safe margin.`, `Set x={${safe.x}} y={${safe.y}} width={${safe.width}} height={${safe.height}} on element "${elementId}".`)
        }
      }
    })

    const foreground = validGeometry.filter((element) => !element.background)
    for (let leftIndex = 0; leftIndex < foreground.length; leftIndex += 1) {
      const left = foreground[leftIndex]!
      for (let rightIndex = leftIndex + 1; rightIndex < foreground.length; rightIndex += 1) {
        const right = foreground[rightIndex]!
        if (!intersects(visualBounds(left), visualBounds(right))) continue
        const position = freePosition(right, foreground.filter((item) => item !== right))
        const fix = position
          ? `Move element "${right.id}" to x={${position.x}} y={${position.y}}; keep width={${nearestGrid(right.width)}} and height={${nearestGrid(right.height)}}.`
          : `Move or resize "${right.id}" so its box no longer intersects "${left.id}".`
        add('error', 'layout/no-overlap', slideNumber, right.id ?? '$element', `Element "${right.id}" overlaps "${left.id}".`, fix)
      }
    }
  })

  for (const [morphId, uses] of morphUse) {
    const uniqueSlides = [...new Set(uses.map((use) => use.slide))].sort((a, b) => a - b)
    if (uniqueSlides.length === 1) {
      const use = uses[0]!
      add('warning', 'morph/unused-id', use.slide, use.element.id ?? '$element', `morphId "${morphId}" appears on only one slide and cannot transition.`, `Reuse morphId="${morphId}" on the matching element on an adjacent slide, or remove it.`)
      continue
    }
    for (let index = 1; index < uniqueSlides.length; index += 1) {
      if (uniqueSlides[index]! - uniqueSlides[index - 1]! <= 1) continue
      const use = uses.find((item) => item.slide === uniqueSlides[index])!
      add('warning', 'morph/non-consecutive', use.slide, use.element.id ?? '$element', `morphId "${morphId}" skips a slide; shared elements should be adjacent.`, `Move the matching morphId="${morphId}" to slide ${uniqueSlides[index - 1]! + 1} or use a new ID.`)
      break
    }
  }

  return makeReport(absoluteFile, deck.slides.length, errors, warnings)
}

export async function checkDeckFile(fileOrDirectory = 'deck.tsx'): Promise<LintReport> {
  try {
    const loaded = await loadDeck(fileOrDirectory)
    return checkDeck(loaded.deck, loaded.file)
  } catch (error) {
    const file = error instanceof DeckLoadError ? error.file : path.resolve(fileOrDirectory)
    const message = error instanceof Error ? error.message : String(error)
    const finding: LintFinding = {
      ruleId: 'contract/load',
      severity: 'error',
      file: path.resolve(file),
      slide: 1,
      elementId: '$deck',
      message,
      fix: 'Export a valid <Deck> with at least one <Slide>, or use JSON with schema "vesp/v1".',
    }
    return makeReport(path.resolve(file), 0, [finding], [])
  }
}

export function summarizeFindings(report: LintReport): string {
  return `${report.summary.errors} errors, ${report.summary.warnings} warnings`
}
