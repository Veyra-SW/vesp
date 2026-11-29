import type { CameraSpec } from './camera.js'
import type { ElementMotion, GlassSpec, KineticMode, KineticSpec, MotionEasing, MotionDirection, MorphSpec, SlideMotion, SlideTransition, SpringPreset } from './motion.js'

export const CANVAS = Object.freeze({ width: 1920, height: 1080, ratio: '16:9', ppi: 144 })
export const SAFE_MARGIN = 80
export const GRID_SIZE = 8
export const VESP_SCHEMA = 'vesp/v1' as const

export type ThemeMode = 'obsidian' | 'warm-paper' | 'studio-light'
export type PaletteToken = 'dominant' | 'secondary' | 'accent' | 'ink' | 'muted'
export type ColorRef = PaletteToken | string
export type TextRole = 'title' | 'body' | 'eyebrow' | 'data-label' | 'code' | 'quote' | 'caption'
export type ShapeKind = 'rect' | 'roundRect' | 'ellipse' | 'line' | 'triangle' | 'chevron' | 'hexagon'
export type { SlideTransition } from './motion.js'

export interface Palette {
  dominant: string
  secondary: string
  accent: string
  ink: string
  muted: string
  usage: {
    dominant: number
    secondary: number
    accent: number
  }
}

export interface Theme {
  mode: ThemeMode
  palette: Palette
}

export interface ElementBase {
  id?: string
  /** Persistent shared-element key. Canonicalized to `morphId` by the loaders. */
  layoutId?: string
  /** Canonical shared-element key; PowerPoint names become `!!<morphId>`. */
  morphId?: string
  /** FLIP tuning for a shared element. Identity comes from layoutId/morphId. */
  morph?: MorphSpec
  x: number
  y: number
  width: number
  height: number
  background?: boolean
  opacity?: number
  rotate?: number
  zIndex?: number
  excludeFromWordCount?: boolean
  /** Deterministic entrance, keyframe path, and ambient loop. */
  motion?: ElementMotion
}

export interface TextElement extends ElementBase {
  type: 'text'
  text: string
  role?: TextRole
  fontSize?: number
  fontFace?: string
  fontWeight?: number | 'normal' | 'medium' | 'semibold' | 'bold'
  tabularNumbers?: boolean
  color?: ColorRef
  align?: 'left' | 'center' | 'right'
  valign?: 'top' | 'middle' | 'bottom'
  italic?: boolean
  letterSpacing?: number
  lineSpacing?: number
  fit?: 'shrink' | 'none'
  /** Spring typography spec. Requires this text to be tokenized in the browser. */
  kinetic?: KineticSpec
}

export interface BoxElement extends ElementBase {
  type: 'box'
  shape?: ShapeKind
  fill?: ColorRef
  stroke?: ColorRef
  lineWidth?: number
  radius?: number
  /** Browser-only frosted material with a specular border. */
  glass?: GlassSpec
}

export interface ShapeElement extends ElementBase {
  type: 'shape'
  shape?: ShapeKind
  fill?: ColorRef
  stroke?: ColorRef
  lineWidth?: number
  radius?: number
  glass?: GlassSpec
}

export interface ImageElement extends ElementBase {
  type: 'image'
  src: string
  alt: string
  fit?: 'cover' | 'contain'
  radius?: number
}

export type ElementDefinition = TextElement | BoxElement | ShapeElement | ImageElement

export interface SlideDefinition {
  id: string
  title: string
  archetype?: string
  backgroundColor?: ColorRef
  transition?: SlideTransition
  /** Length of the slide's deterministic motion timeline in milliseconds. */
  duration?: number
  /** Direction and easing used by the slide transition preset. */
  slideMotion?: SlideMotion
  /** Virtual camera framing for this slide's 1920 × 1080 world. */
  camera?: CameraSpec
  notes?: string
  elements: ElementDefinition[]
}

export interface DeckDefinition {
  schema: typeof VESP_SCHEMA
  title: string
  author?: string
  theme: Theme
  slides: SlideDefinition[]
  metadata?: Record<string, string | number | boolean>
}

export interface DeckProps {
  title: string
  author?: string
  theme?: Theme
  children?: unknown
}

export interface SlideProps {
  id: string
  title: string
  archetype?: string
  backgroundColor?: ColorRef
  transition?: SlideTransition
  duration?: number
  slideMotion?: SlideMotion
  camera?: CameraSpec
  easing?: MotionEasing
  direction?: MotionDirection
  notes?: string
  children?: unknown
}

export interface TextProps extends Omit<TextElement, 'type' | 'text'> {
  text?: string
  children?: unknown
}

export interface BoxProps extends Omit<BoxElement, 'type'> {
  children?: unknown
}

/** A native box whose persistent layoutId drives browser FLIP and PowerPoint Morph. */
export interface MorphElementProps extends BoxProps {
  layoutId: string
}

export interface ShapeProps extends Omit<ShapeElement, 'type'> {
  children?: unknown
}

export interface ImageProps extends Omit<ImageElement, 'type'> {}

/** Slide-level directive, serialized to `SlideDefinition.camera`. */
export interface CameraProps extends CameraSpec {}

/** Text with deterministic spring-timed word, character, or line tokens. */
export interface KineticTextProps extends Omit<TextProps, 'kinetic'> {
  mode?: KineticMode
  spring?: SpringPreset
  delay?: number
  duration?: number
  stagger?: number
  distance?: number
}

/** Frosted box with backdrop blur and a specular border. */
export interface GlassCardProps extends Omit<BoxProps, 'glass'> {
  blur?: number
  opacity?: number
  border?: number
}

export type FindingSeverity = 'error' | 'warning'

export interface LintFinding {
  ruleId: string
  severity: FindingSeverity
  file: string
  slide: number
  elementId: string
  message: string
  fix: string
}

export interface LintSummary {
  slides: number
  errors: number
  warnings: number
}

export interface LintReport {
  ok: boolean
  file: string
  summary: LintSummary
  errors: LintFinding[]
  warnings: LintFinding[]
}
