/**
 * Deterministic hybrid media capture. Every frame is a pure function of slide
 * index and milliseconds, sampled at a fixed 60 fps from the seekable runtime.
 * The first and last frames are the same settled frame so the MP4 loops cleanly.
 */
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { execFile as execFileCallback } from 'node:child_process'
import { promisify } from 'node:util'
import type { Page } from 'playwright'
import type { DeckDefinition } from '../../contract/types.js'
import { resolvedDuration } from '../../contract/motion.js'
import { renderDeckHtml } from '../browser.js'

const execFile = promisify(execFileCallback)
const FPS = 60
const HOLD_FRAMES = 8

interface VespWindow {
  __vespPause: (paused: boolean) => void
  __vespSeek: (index: number, time: number) => void
}

export interface SlideMedia {
  video: string
  poster: string
  objectName: string
  hash: string
  frames: number
  fps: number
}

export interface MediaOptions {
  /** Deck directory, used to resolve local images in the browser runtime. */
  directory?: string
  /** Directory for generated video and poster files. Defaults to `directory`. */
  outputDirectory?: string
  fps?: number
}

/** Content-derived name: the same deck and slide always produce the same asset. */
export function mediaAssetName(deck: DeckDefinition, index: number): string {
  const payload = JSON.stringify({
    title: deck.title,
    theme: deck.theme,
    slide: deck.slides[index],
  })
  const hash = createHash('sha256').update(payload).digest('hex').slice(0, 10)
  return `vesp-slide-${index + 1}-${hash}`
}

export async function mediaAvailable(): Promise<boolean> {
  try {
    await execFile('ffmpeg', ['-version'])
    await import('playwright')
    return true
  } catch {
    return false
  }
}

async function launchPage(deck: DeckDefinition, directory: string): Promise<{ page: Page; close: () => Promise<void> }> {
  let browser
  try {
    const { chromium } = await import('playwright')
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : ''
    throw new Error(`Hybrid PPTX needs Playwright and Chromium. Install with "npm install playwright && npx playwright install chromium".${detail}`)
  }
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const html = await renderDeckHtml(deck, { directory, showChrome: false })
    await page.setContent(html, { waitUntil: 'load' })
    await page.evaluate(async () => { await document.fonts.ready })
    await page.waitForFunction(() => document.documentElement.dataset.vespReady === 'true')
    await page.evaluate(() => (window as unknown as VespWindow).__vespPause(true))
    return { page, close: () => browser.close() }
  } catch (error) {
    await browser.close()
    throw error
  }
}

/** Capture one slide at 60 fps and encode a looping MP4 with a static poster. */
export async function captureSlideMedia(
  deck: DeckDefinition,
  index: number,
  options: MediaOptions = {},
): Promise<SlideMedia> {
  const directory = options.directory ?? process.cwd()
  const fps = options.fps && options.fps > 0 ? Math.round(options.fps) : FPS
  const duration = resolvedDuration(deck.slides[index]?.duration)
  const settled = Math.max(1, duration - 1)
  const transitionFrames = Math.max(fps, Math.min(fps * 8, Math.round((duration / 1000) * fps)))
  const name = mediaAssetName(deck, index)
  const outputDirectory = options.outputDirectory ?? directory
  await fs.mkdir(outputDirectory, { recursive: true })
  const video = path.join(outputDirectory, `${name}.mp4`)
  const poster = path.join(outputDirectory, `${name}-poster.png`)
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'vesp-hybrid-'))
  const { page, close } = await launchPage(deck, directory)

  try {
    const seek = async (time: number) => {
      await page.evaluate((at) => (window as unknown as VespWindow).__vespSeek(at.slide, at.time), { slide: index, time })
    }
    const capture = async (frame: number, destination: string) => {
      await page.screenshot({ path: destination, type: 'png', animations: 'allow', caret: 'hide' })
      return destination
    }
    const framePath = (frame: number) => path.join(scratch, `frame-${String(frame).padStart(6, '0')}.png`)

    // The poster is the static fallback; the video itself must start at the
    // beginning of the incoming transition, not on a settled hold frame.
    await seek(settled)
    await capture(0, poster)
    let frame = 0
    for (let tick = 0; tick < transitionFrames; tick += 1) {
      await seek((tick / Math.max(1, transitionFrames - 1)) * settled)
      await capture(frame, framePath(frame))
      frame += 1
    }
    await seek(settled)
    const ending = framePath(frame)
    await capture(frame, ending)
    frame += 1
    for (let hold = 1; hold < HOLD_FRAMES; hold += 1) {
      await fs.copyFile(ending, framePath(frame))
      frame += 1
    }
    await page.close()
    await close()

    try {
      await execFile('ffmpeg', [
        '-hide_banner', '-loglevel', 'error', '-y',
        '-framerate', String(fps),
        '-i', path.join(scratch, 'frame-%06d.png'),
        '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-g', String(fps),
        video,
      ])
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      throw new Error(`Hybrid MP4 encoding failed. Install ffmpeg with libx264. ${detail}`)
    }
    return { video, poster, objectName: name, hash: createHash('sha256').update(name).digest('hex').slice(0, 8), frames: frame, fps }
  } finally {
    await fs.rm(scratch, { recursive: true, force: true })
  }
}

/** Cover images must be data URIs for pptxgenjs's addMedia(). */
export async function posterDataUri(poster: string): Promise<string> {
  const buffer = await fs.readFile(poster)
  return `data:image/png;base64,${buffer.toString('base64')}`
}
