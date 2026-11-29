/**
 * Fidelity-mode PowerPoint writer. Slides whose authored motion has no native
 * OOXML equivalent are rendered through the seekable browser runtime into a
 * deterministic 60 fps MP4 background, while editable text overlays remain in
 * the package. Object names, transitions, and timing follow the same patch path
 * as the native writer so the two modes stay contract-compatible.
 */
import path from 'node:path'
import type { DeckDefinition, SlideDefinition } from '../../contract/types.js'
import { DEFAULT_CAMERA, cameraChanged, cameraState } from '../camera.js'
import { captureSlideMedia, mediaAvailable, posterDataUri } from './media.js'
import type { SlideMedia } from './media.js'
import { buildPptxCore } from './native.js'
import type { PptxBuildOptions, PptxMediaAsset, PptxResult } from './native.js'

/**
 * Only effects that change the pixels of a whole slide need video capture.
 * Glass is deliberately excluded: PowerPoint cannot blur a backdrop, but the
 * native writer already emits a clean translucent fill with a white outline.
 * Video backgrounds would duplicate the visible text under the editable
 * overlays, so glass stays native even in `hybrid` and `auto` modes.
 */
export function slideRequiresHybrid(slide: SlideDefinition): boolean {
  if (slide.camera && cameraChanged(cameraState(slide.camera), DEFAULT_CAMERA)) return true
  return slide.elements.some((element) => element.type === 'text' && Boolean(element.kinetic))
}

/**
 * Include neighbours of camera slides: the transition into a plain slide still
 * interpolates from the previous camera and must be captured on both sides.
 */
export function hybridSlideIndexes(deck: DeckDefinition): number[] {
  const indexes: number[] = []
  deck.slides.forEach((slide, index) => {
    if (slideRequiresHybrid(slide)) indexes.push(index)
  })
  const neighbours = new Set<number>(indexes)
  indexes.forEach((index) => {
    if (index > 0) neighbours.add(index - 1)
    if (index < deck.slides.length - 1) neighbours.add(index + 1)
  })
  const cameraSlides = deck.slides
    .map((slide, index) => (slide.camera && cameraChanged(cameraState(slide.camera), DEFAULT_CAMERA) ? index : -1))
    .filter((index) => index >= 0)
  cameraSlides.forEach((index) => {
    if (index > 0) neighbours.add(index - 1)
    if (index < deck.slides.length - 1) neighbours.add(index + 1)
  })
  return [...neighbours].sort((a, b) => a - b)
}

/** Throw when hybrid prerequisites are missing, never silently degrade. */
export function assertHybridAvailable(): Promise<void> {
  return mediaAvailable().then((available) => {
    if (!available) {
      throw new Error('Hybrid PPTX needs Playwright with Chromium and ffmpeg on PATH. Install with "npm install playwright && npx playwright install chromium" and an ffmpeg build that includes libx264.')
    }
  })
}

export async function buildHybridPptx(deck: DeckDefinition, options: PptxBuildOptions): Promise<PptxResult> {
  await assertHybridAvailable()
  const videoSlides = new Set(hybridSlideIndexes(deck))
  const directory = options.directory ?? process.cwd()
  const outputDirectory = path.dirname(path.resolve(options.output))
  const assets = new Map<number, SlideMedia>()

  // Capture sequentially: one Chromium page at a time keeps frames deterministic.
  for (const index of videoSlides) {
    assets.set(index, await captureSlideMedia(deck, index, { directory, outputDirectory }))
  }

  const mediaFor = async (index: number): Promise<PptxMediaAsset | undefined> => {
    const asset = assets.get(index)
    if (!asset) return undefined
    return {
      path: asset.video,
      cover: await posterDataUri(asset.poster),
      objectName: asset.objectName,
    }
  }

  return buildPptxCore(deck, {
    ...options,
    videoSlides,
    videoForSlide: mediaFor,
  })
}
