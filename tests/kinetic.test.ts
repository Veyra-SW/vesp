import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { createElement } from 'react'
import JSZip from 'jszip'
import { Camera, Deck, GlassCard, KineticText, Slide, deckFromJsx, normalizeDeck } from '../src/contract/index.js'
import { loadDeck } from '../src/contract/loader.js'
import type { DeckDefinition } from '../src/contract/types.js'
import { renderDeckHtml } from '../src/engine/browser.js'
import {
  DEFAULT_CAMERA, cameraChanged, cameraState, interpolateCamera, projectBox, projectPoint,
} from '../src/engine/camera.js'
import { kineticBudget, resolveKinetic, springStep, springValue, tokenTimings } from '../src/engine/kinetic.js'
import {
  buildPptx, hybridSlideIndexes, isPptxMode, mediaAssetName, slideRequiresHybrid,
} from '../src/engine/pptx.js'
import { checkDeck } from '../src/linter/index.js'

function smallDeck(): DeckDefinition {
  return normalizeDeck({
    title: 'Kinetic contract',
    slides: [{
      title: 'Opening',
      duration: 1600,
      camera: { x: 640, y: 400, zoom: 1.25, rotate: 6 },
      elements: [
        { type: 'text', id: 'headline', role: 'title', x: 128, y: 216, width: 960, height: 192, fontSize: 56, color: 'ink', text: 'Motion with intent.', kinetic: { mode: 'word', spring: 'snappy', delay: 80 } },
        { type: 'box', id: 'panel', x: 1200, y: 520, width: 480, height: 320, fill: 'accent', glass: { blur: 24, opacity: 0.4 } },
      ],
    }],
  })
}

test('camera projection keeps the focus point centred and honours zoom', () => {
  assert.deepEqual(projectPoint({ x: 960, y: 540 }, undefined), { x: 960, y: 540 })
  assert.deepEqual(projectPoint({ x: 640, y: 400 }, cameraState({ x: 640, y: 400, zoom: 2 })), { x: 960, y: 540 })
  assert.deepEqual(projectPoint({ x: 740, y: 400 }, cameraState({ x: 640, y: 400, zoom: 2 })), { x: 1160, y: 540 })
})

test('camera rotation uses the shortest arc and settles exactly', () => {
  const from = cameraState({ rotate: 170, x: 960, y: 540, zoom: 1 })
  const to = cameraState({ rotate: -170, x: 960, y: 540, zoom: 1 })
  const middle = interpolateCamera(from, to, 0.5)
  assert.ok(Math.abs(middle.rotate - 180) < 1e-9)
  assert.deepEqual(interpolateCamera(from, to, 1), to)
  assert.equal(cameraChanged(DEFAULT_CAMERA, cameraState({})), false)
  assert.equal(cameraChanged(DEFAULT_CAMERA, from), true)
  const rotated = projectPoint({ x: 1060, y: 540 }, cameraState({ x: 960, y: 540, zoom: 1, rotate: 90 }))
  assert.ok(Math.abs(rotated.x - 960) < 1e-9)
  assert.ok(Math.abs(rotated.y - 640) < 1e-9)
  const box = projectBox({ x: 910, y: 490, width: 100, height: 100 }, cameraState({ x: 960, y: 540, zoom: 1, rotate: 90 }))
  assert.ok(Math.abs(box.width - 100) < 1e-9)
  assert.ok(Math.abs(box.height - 100) < 1e-9)
})

test('spring token timing is deterministic and stays inside its budget', () => {
  const spec = { mode: 'word' as const, spring: 'snappy' as const, delay: 100, stagger: 50, duration: 400 }
  const tokens = tokenTimings('one two three', spec)
  assert.deepEqual(tokens.map((token) => token.delay), [100, 150, 200])
  assert.deepEqual(tokens.map((token) => token.text), ['one', 'two', 'three'])
  assert.equal(kineticBudget('one two three', spec), 600)
  assert.equal(tokenTimings('a  b\nc', { mode: 'char' }).length, 3)
  assert.deepEqual(tokenTimings('first\nsecond', { mode: 'line' }).map((token) => token.line), [0, 1])
  assert.equal(resolveKinetic().spring, 'snappy')
  assert.equal(springStep(resolveKinetic().preset, 0), 0)
  assert.equal(springStep(resolveKinetic().preset, 1), 1)
  const samples = Array.from({ length: 100 }, (_, index) => springStep(resolveKinetic().preset, index / 99))
  assert.ok(Math.max(...samples) > 1, 'underdamped spring overshoots before settling')
  assert.equal(springStep(resolveKinetic().preset, 1.5), 1)
  const resolved = resolveKinetic(spec)
  assert.equal(springValue(tokens[0]!, 50, resolved), 0)
  assert.equal(springValue(tokens[0]!, 500, resolved), 1)
})

test('TSX and JSON loaders serialize camera, kinetic text, and glass cards', () => {
  const deck = deckFromJsx(createElement(Deck, { title: 'Phase two' },
    createElement(Slide, { title: 'Opening' },
      createElement(Camera, { x: 800, zoom: 1.5, rotate: -3 }),
      createElement(KineticText, { id: 'headline', role: 'title', x: 128, y: 216, width: 1000, height: 192, fontSize: 56, color: 'ink', mode: 'char', spring: 'smooth' }, 'Spring type.'),
      createElement(GlassCard, { id: 'panel', x: 1200, y: 520, width: 480, height: 320, fill: 'accent', blur: 20, opacity: 0.3 }),
    ),
  ))
  assert.deepEqual(deck.slides[0]?.camera, { x: 800, zoom: 1.5, rotate: -3 })
  assert.equal(deck.slides[0]?.elements.length, 2)
  assert.equal(deck.slides[0]?.elements[0]?.type, 'text')
  assert.equal(deck.slides[0]?.elements[0]?.kinetic?.mode, 'char')
  assert.equal(deck.slides[0]?.elements[0]?.kinetic?.spring, 'smooth')
  assert.equal(deck.slides[0]?.elements[1]?.type, 'box')
  assert.deepEqual(deck.slides[0]?.elements[1]?.glass, { blur: 20, opacity: 0.3 })
  const json = normalizeDeck({
    title: 'Phase two',
    slides: [{ title: 'Opening', camera: { x: 700, zoom: 0 }, elements: [
      { type: 'text', id: 'headline', role: 'title', x: 128, y: 216, width: 1000, height: 192, fontSize: 56, color: 'ink', text: 'Spring type.', kinetic: { mode: 'bogus', spring: 'smooth' } },
    ] }],
  })
  assert.equal(json.slides[0]?.camera?.zoom, undefined)
  assert.equal(json.slides[0]?.elements[0]?.kinetic?.mode, undefined)
  assert.equal(json.slides[0]?.elements[0]?.kinetic?.spring, 'smooth')
})

test('browser HTML renders a camera world, kinetic tokens, and glass material', async () => {
  const deck = smallDeck()
  const html = await renderDeckHtml(deck, { directory: process.cwd(), showChrome: false })
  assert.match(html, /<div class="world">/)
  assert.match(html, /class="node shape-node glass-node/)
  assert.match(html, /backdrop-filter:blur\(24px\)/)
  assert.match(html, /class="vesp-unit vesp-kinetic" data-unit="0"/)
  assert.match(html, /function springStep/)
})

test('seek is a pure function of slide and time, so captured frames are deterministic', async () => {
  const deck = normalizeDeck({
    title: 'Seek purity',
    slides: [
      { title: 'One', duration: 1600, elements: [] },
      { title: 'Two', duration: 1600, camera: { x: 640, y: 400, zoom: 1.25, rotate: 6 }, elements: [] },
    ],
  })
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    await page.setContent(await renderDeckHtml(deck, { directory: process.cwd(), showChrome: false }), { waitUntil: 'load' })
    await page.evaluate(async () => { await document.fonts.ready })
    await page.waitForFunction(() => document.documentElement.dataset.vespReady === 'true')
    await page.evaluate(() => (window as any).__vespPause(true))
    const snapshot = async (time: number) => {
      await page.evaluate((at) => (window as any).__vespSeek(at.slide, at.time), { slide: 1, time })
      return page.evaluate(() => {
        const slide = document.querySelectorAll('.slide')[1] as HTMLElement
        const world = slide.querySelector('.world') as HTMLElement
        return `${slide.style.transform}|${slide.style.opacity}|${world.style.transform}`
      })
    }
    const direct = await snapshot(400)
    await page.evaluate(() => (window as any).__vespSeek(1, 1600))
    const afterOtherFrame = await snapshot(400)
    assert.equal(afterOtherFrame, direct)
    assert.notEqual(direct, await snapshot(0))
    assert.match(direct, /scale\(1\.0625\)/)
  } finally {
    await browser.close()
  }
})

test('linter validates kinetic modes, springs, budgets, and camera fields', () => {
  const deck = normalizeDeck({
    title: 'Kinetic lint',
    slides: [{ title: 'Opening', duration: 500, elements: [
      { type: 'text', id: 'headline', role: 'title', x: 128, y: 216, width: 1000, height: 192, fontSize: 56, color: 'ink', text: 'one two three four five', kinetic: { delay: 1000, stagger: 400 } },
    ] }],
  })
  // Normalization drops invalid names; exercise the linter's defensive checks directly.
  deck.slides[0]!.camera = { zoom: -1 }
  const text = deck.slides[0]!.elements[0]!
  if (text.type === 'text' && text.kinetic) {
    text.kinetic.mode = 'bad' as never
    text.kinetic.spring = 'wild' as never
  }
  const report = checkDeck(deck, 'deck.json')
  const rules = [...report.errors, ...report.warnings].map((finding) => finding.ruleId)
  assert.ok(rules.includes('motion/camera'))
  assert.ok(rules.includes('motion/kinetic-mode'))
  assert.ok(rules.includes('motion/kinetic-spring'))
  assert.ok(rules.includes('motion/kinetic-budget'))
})

test('hybrid detection flags camera and kinetic slides, never glass alone', () => {
  const deck = smallDeck()
  assert.equal(slideRequiresHybrid(deck.slides[0]!), true)
  assert.deepEqual(hybridSlideIndexes(deck), [0])
  const glassOnly = normalizeDeck({ title: 'Glass only', slides: [
    { title: 'Glass', elements: [{ type: 'box', id: 'panel', x: 1200, y: 520, width: 480, height: 320, fill: 'secondary', glass: { blur: 24, opacity: 0.4 } }] },
  ] })
  assert.equal(slideRequiresHybrid(glassOnly.slides[0]!), false)
  assert.deepEqual(hybridSlideIndexes(glassOnly), [])
  const plain = normalizeDeck({ title: 'Plain', slides: [
    { title: 'One', elements: [] }, { title: 'Two', elements: [] },
    { title: 'Three', elements: [] },
  ] })
  assert.deepEqual(hybridSlideIndexes(plain), [])
  plain.slides[1]!.camera = { x: 400 }
  assert.deepEqual(hybridSlideIndexes(plain), [0, 1, 2])
  assert.equal(mediaAssetName(deck, 0), mediaAssetName(deck, 0))
  assert.notEqual(mediaAssetName(deck, 0), mediaAssetName(plain, 0))
  assert.equal(isPptxMode('auto'), true)
  assert.equal(isPptxMode('cinematic'), false)
})

test('native PowerPoint approximates kinetic text with a native word build', async () => {
  const { deck, directory } = await loadDeck(path.resolve('examples/flagship/deck.tsx'))
  const kineticDeck = normalizeDeck({
    ...deck,
    slides: [{
      ...deck.slides[0]!,
      elements: deck.slides[0]!.elements.map((element) => element.id === 'title'
        ? { ...element, kinetic: { mode: 'word' as const, spring: 'snappy' as const } }
        : element),
    }],
  })
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'vesp-kinetic-pptx-'))
  try {
    const result = await buildPptx(kineticDeck, { directory, output: path.join(scratch, 'kinetic.pptx'), mode: 'native' })
    const archive = await JSZip.loadAsync(await fs.readFile(result.output))
    const xml = await archive.file('ppt/slides/slide1.xml')!.async('string')
    assert.match(xml, /<p:iterate type="wd"/)
    assert.match(xml, /presetID="10"/)
  } finally {
    await fs.rm(scratch, { recursive: true, force: true })
  }
})
