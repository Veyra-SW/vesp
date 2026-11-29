import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { execFile as execFileCallback } from 'node:child_process'
import { promisify } from 'node:util'
import type { Browser } from 'playwright'
import type { DeckDefinition } from '../contract/types.js'
import { resolvedDuration } from '../contract/motion.js'
import { renderDeckHtml } from './browser.js'

const execFile = promisify(execFileCallback)

export interface BrowserVerification {
  slides: number
  stage: { width: number; height: number }
  consoleErrors: string[]
  pageErrors: string[]
}

interface VespWindow {
  __vespPause: (paused: boolean) => void
  __vespSetSlide: (index: number) => void
  __vespGoToSlide: (index: number, animate: boolean) => Promise<void>
  __vespSeek: (index: number, time: number) => void
  __vespState: () => { current: number; slides: number; animating: boolean; duration: number }
}

async function launchChromium(): Promise<Browser> {
  try {
    const { chromium } = await import('playwright')
    return await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  } catch (error) {
    const detail = error instanceof Error ? ` ${error.message}` : ''
    throw new Error(`Chromium export needs Playwright and its browser. Install with "npm install playwright && npx playwright install chromium".${detail}`)
  }
}

async function preparePage(browser: Browser, deck: DeckDefinition, directory: string) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const html = await renderDeckHtml(deck, { directory, showChrome: false })
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(async () => { await document.fonts.ready })
  await page.waitForFunction(() => document.documentElement.dataset.vespReady === 'true')
  // Exports drive a seekable clock; the idle ambient loop must not race it.
  await page.evaluate(() => (window as unknown as VespWindow).__vespPause(true))
  return page
}

export async function exportDeckPdf(deck: DeckDefinition, directory: string, outputFile: string): Promise<{ output: string; bytes: number }> {
  const output = path.resolve(outputFile)
  await fs.mkdir(path.dirname(output), { recursive: true })
  const browser = await launchChromium()
  try {
    const page = await preparePage(browser, deck, directory)
    // Print every slide in its settled state, including keyframe end positions.
    for (let index = 0; index < deck.slides.length; index += 1) {
      await page.evaluate((slide) => (window as unknown as VespWindow).__vespSeek(slide, 10_000_000), index)
    }
    await page.emulateMedia({ media: 'print' })
    await page.pdf({
      path: output,
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false,
      tagged: true,
    })
    await page.close()
  } finally {
    await browser.close()
  }
  const stats = await fs.stat(output)
  return { output, bytes: stats.size }
}

async function appendFrame(source: string, directory: string, index: number): Promise<number> {
  const destination = path.join(directory, `frame-${String(index).padStart(6, '0')}.png`)
  try {
    await fs.link(source, destination)
  } catch {
    await fs.copyFile(source, destination)
  }
  return index + 1
}

export async function exportDeckMp4(deck: DeckDefinition, directory: string, outputFile: string): Promise<{ output: string; bytes: number; frames: number }> {
  const output = path.resolve(outputFile)
  await fs.mkdir(path.dirname(output), { recursive: true })
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'vesp-mp4-'))
  const browser = await launchChromium()
  const fps = 30
  const transitionFrames = 30
  const holdFrames = 24
  let frame = 0
  try {
    const page = await preparePage(browser, deck, directory)
    const capture = async () => {
      const file = path.join(scratch, `capture-${String(frame).padStart(6, '0')}.png`)
      await page.screenshot({ path: file, type: 'png', animations: 'allow', caret: 'hide' })
      frame = await appendFrame(file, scratch, frame)
      return file
    }
    const seek = async (index: number, time: number) => {
      await page.evaluate(({ slide, at }) => (window as unknown as VespWindow).__vespSeek(slide, at), { slide: index, at: time })
    }

    for (let slideIndex = 0; slideIndex < deck.slides.length; slideIndex += 1) {
      const duration = resolvedDuration(deck.slides[slideIndex]?.duration)
      // The opening slide plays its entrance; later slides play transition + builds.
      for (let tick = 0; tick < transitionFrames; tick += 1) {
        await seek(slideIndex, (tick / (transitionFrames - 1)) * duration)
        await capture()
      }
      const still = await capture()
      for (let hold = 1; hold < holdFrames; hold += 1) frame = await appendFrame(still, scratch, frame)
    }
    await page.close()
  } finally {
    await browser.close()
  }

  try {
    await execFile('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-framerate', String(fps),
      '-i', path.join(scratch, 'frame-%06d.png'),
      '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', output,
    ])
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(`MP4 encoding failed. Install ffmpeg and confirm libx264 is available. ${detail}`)
  } finally {
    await fs.rm(scratch, { recursive: true, force: true })
  }
  const stats = await fs.stat(output)
  return { output, bytes: stats.size, frames: frame }
}

function findMorphPair(deck: DeckDefinition): { from: number; to: number } | undefined {
  for (let to = 1; to < deck.slides.length; to += 1) {
    const transition = deck.slides[to]?.transition
    if (!transition || transition === 'none' || transition === 'cut') continue
    const previous = new Set(deck.slides[to - 1]!.elements.map((element) => element.morphId).filter(Boolean))
    if (deck.slides[to]!.elements.some((element) => element.morphId && previous.has(element.morphId))) {
      return { from: to - 1, to }
    }
  }
  return undefined
}

export async function verifyBrowserDeck(deck: DeckDefinition, directory: string): Promise<BrowserVerification> {
  const browser = await launchChromium()
  const consoleErrors: string[] = []
  const pageErrors: string[] = []
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => pageErrors.push(error.message))
    const html = await renderDeckHtml(deck, { directory, showChrome: true })
    await page.setContent(html, { waitUntil: 'load' })
    await page.evaluate(async () => { await document.fonts.ready })
    await page.waitForFunction(() => document.documentElement.dataset.vespReady === 'true')
    await page.evaluate(() => (window as unknown as VespWindow).__vespPause(true))
    const initial = await page.locator('#stage').boundingBox()
    for (let index = 0; index < deck.slides.length; index += 1) {
      await page.evaluate((target) => (window as unknown as VespWindow).__vespSetSlide(target), index)
      const rendered = await page.locator('.slide.active').getAttribute('data-slide')
      if (rendered !== String(index + 1)) pageErrors.push(`Slide ${index + 1} did not become active.`)
    }

    const morphPair = findMorphPair(deck)
    if (morphPair) {
      // Seek twice to the same clock value and compare the rendered morph geometry.
      const duration = resolvedDuration(deck.slides[morphPair.to]?.duration)
      const clock = Math.min(360, Math.round(duration * 0.3))
      const sample = () => page.evaluate(() => {
        const flight = document.querySelector('#stage .morph-flight') as HTMLElement | null
        return flight ? `${flight.style.left}|${flight.style.top}|${flight.style.width}|${flight.style.transform}` : 'none'
      })
      await page.evaluate(({ to, time }) => (window as unknown as VespWindow).__vespSeek(to, time), { to: morphPair.to, time: clock })
      const first = await sample()
      await page.evaluate((from) => (window as unknown as VespWindow).__vespSeek(from, 0), morphPair.from)
      await page.evaluate(({ to, time }) => (window as unknown as VespWindow).__vespSeek(to, time), { to: morphPair.to, time: clock })
      const second = await sample()
      if (first === 'none' || first !== second) pageErrors.push('Seekable morph motion is not deterministic.')
      await page.evaluate(({ from, to }) => {
        const api = window as unknown as VespWindow
        api.__vespSetSlide(from)
        void api.__vespGoToSlide(to, true)
      }, morphPair)
      await page.waitForTimeout(120)
      if (await page.locator('#stage .morph-flight').count() === 0) pageErrors.push('Shared Morph elements did not create a browser flight.')
      await page.waitForTimeout(duration + 120)
      const transitioned = await page.locator('.slide.active').getAttribute('data-slide')
      if (transitioned !== String(morphPair.to + 1)) pageErrors.push(`The browser transition did not settle on slide ${morphPair.to + 1}.`)
    }
    await page.close()
    return {
      slides: deck.slides.length,
      stage: { width: initial?.width ?? 0, height: initial?.height ?? 0 },
      consoleErrors,
      pageErrors,
    }
  } finally {
    await browser.close()
  }
}
