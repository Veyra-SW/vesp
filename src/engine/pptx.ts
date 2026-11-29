/**
 * PowerPoint build facade. One deck compiles through one of two writers:
 * native editable OpenXML, or hybrid video-background fidelity. The mode is a
 * build-time output choice, never an authoring concern.
 */
import type { DeckDefinition } from '../contract/types.js'
import { assertHybridAvailable, buildHybridPptx, hybridSlideIndexes } from './pptx/hybrid.js'
import { mediaAvailable } from './pptx/media.js'
import { buildNativePptx } from './pptx/native.js'

export * from './pptx/native.js'
export * from './pptx/hybrid.js'
export * from './pptx/media.js'

export type PptxMode = 'native' | 'hybrid' | 'auto'

const MODES: readonly PptxMode[] = ['native', 'hybrid', 'auto']

export function isPptxMode(value: unknown): value is PptxMode {
  return typeof value === 'string' && MODES.includes(value as PptxMode)
}

/**
 * `native` always writes editable objects. `hybrid` requires media encoding and
 * fails loudly if it is missing. `auto` uses hybrid only when effects need it
 * and the environment can encode, otherwise it writes native and says why on
 * stderr.
 */
export async function buildPptx(deck: DeckDefinition, options: import('./pptx/native.js').PptxBuildOptions): Promise<import('./pptx/native.js').PptxResult> {
  const mode = options.mode ?? 'native'
  if (!isPptxMode(mode)) throw new Error(`Unknown PowerPoint mode "${String(mode)}". Use native, hybrid, or auto.`)
  if (mode === 'native') return buildNativePptx(deck, options)

  const fidelitySlides = hybridSlideIndexes(deck)
  if (fidelitySlides.length === 0) return buildNativePptx(deck, options)

  const available = await mediaAvailable()
  if (!available) {
    if (mode === 'hybrid') await assertHybridAvailable()
    process.stderr.write(`vesp: slides ${fidelitySlides.map((index) => index + 1).join(', ')} use camera or kinetic type; media encoding is unavailable, falling back to native editable PPTX.\n`)
    return buildNativePptx(deck, options)
  }
  return buildHybridPptx(deck, options)
}
