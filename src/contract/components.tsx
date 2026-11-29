import type { ReactElement } from 'react'
import type { BoxProps, CameraProps, DeckProps, GlassCardProps, ImageProps, KineticTextProps, MorphElementProps, ShapeProps, SlideProps, TextProps } from './types.js'

type VespTag = 'Deck' | 'Slide' | 'Text' | 'Box' | 'MorphElement' | 'Shape' | 'Image' | 'Camera' | 'KineticText' | 'GlassCard'
type VespComponent<P> = ((props: P) => ReactElement | null) & { __vespTag: VespTag; displayName?: string }

function component<P>(tag: VespTag): VespComponent<P> {
  const value = (() => null) as unknown as VespComponent<P>
  Object.defineProperty(value, '__vespTag', { value: tag })
  Object.defineProperty(value, 'displayName', { value: `Vesp${tag}` })
  return value
}

/** Root of a deterministic 1920 × 1080 presentation. */
export const Deck = component<DeckProps>('Deck')
/** One ordered 16:9 frame. */
export const Slide = component<SlideProps>('Slide')
/** Editable native text. Font sizes are PowerPoint points. */
export const Text = component<TextProps>('Text')
/** Editable native shape, rectangle by default. */
export const Box = component<BoxProps>('Box')
/** Shared box with a persistent layoutId for FLIP and PowerPoint Morph. */
export const MorphElement = component<MorphElementProps>('MorphElement')
/** Editable native geometric shape. */
export const Shape = component<ShapeProps>('Shape')
/** Local, editable picture object. */
export const Image = component<ImageProps>('Image')
/** Slide-level virtual camera: pan, zoom, and rotate the authored world. */
export const Camera = component<CameraProps>('Camera')
/** Text revealed token by token on a contract-owned spring curve. */
export const KineticText = component<KineticTextProps>('KineticText')
/** Frosted glass card with backdrop blur and a specular border. */
export const GlassCard = component<GlassCardProps>('GlassCard')

export type { DeckProps, SlideProps, TextProps, BoxProps, MorphElementProps, ShapeProps, ImageProps, CameraProps, KineticTextProps, GlassCardProps }
