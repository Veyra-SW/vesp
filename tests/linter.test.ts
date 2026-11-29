import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { loadDeck } from '../src/contract/loader.js'
import type { DeckDefinition } from '../src/contract/types.js'
import { THEMES } from '../src/contract/themes.js'
import { checkDeck } from '../src/linter/index.js'

test('flagship deck has zero errors and warnings', async () => {
  const { deck, file } = await loadDeck(path.resolve('examples/flagship/deck.tsx'))
  const report = checkDeck(deck, file)
  assert.equal(report.ok, true)
  assert.deepEqual(report.summary, { slides: 8, errors: 0, warnings: 0 })
})

test('masterpiece deck stays lint-clean across twelve cinematic slides', async () => {
  const { deck, file } = await loadDeck(path.resolve('examples/masterpiece/deck.tsx'))
  const report = checkDeck(deck, file)
  assert.equal(report.ok, true)
  assert.deepEqual(report.summary, { slides: 12, errors: 0, warnings: 0 })
  const transitions = new Set(deck.slides.map((slide) => slide.transition))
  assert.ok(transitions.has('morph'))
  assert.ok(transitions.has('curtain'))
  assert.ok(transitions.has('depth'))
})

test('findings identify file, slide, element, and copy-ready fix', async () => {
  const loaded = await loadDeck(path.resolve('examples/flagship/deck.tsx'))
  const deck = structuredClone(loaded.deck) as DeckDefinition
  deck.slides[0]!.title = 'This title has far too many words and must be shortened today'
  const title = deck.slides[0]!.elements.find((element) => element.id === 'cover-title')!
  if (title.type === 'text') {
    title.text = 'This title has far too many words and must be shortened today'
    title.fontSize = 20
    title.height = 32
    title.x = 81
    title.text += ' — not allowed'
  }
  const report = checkDeck(deck, '/virtual/brief.tsx')
  const ruleIds = new Set(report.errors.map((finding) => finding.ruleId))
  assert.ok(ruleIds.has('copy/title-word-limit'))
  assert.ok(ruleIds.has('copy/no-em-dash'))
  assert.ok(ruleIds.has('type/minimum-size'))
  assert.ok(ruleIds.has('type/text-fit'))
  assert.ok(ruleIds.has('layout/spacing-grid'))
  const finding = report.errors.find((item) => item.ruleId === 'copy/no-em-dash')!
  assert.equal(finding.file, '/virtual/brief.tsx')
  assert.equal(finding.slide, 1)
  assert.equal(finding.elementId, 'cover-title')
  assert.match(finding.fix, /Replace the content/)
})

test('morph IDs warn when unpaired or duplicated on a slide', async () => {
  const loaded = await loadDeck(path.resolve('examples/flagship/deck.tsx'))
  const deck = structuredClone(loaded.deck) as DeckDefinition
  deck.slides[0]!.elements.push({
    type: 'box', id: 'orphan', morphId: 'lonely', x: 128, y: 856, width: 64, height: 64, fill: 'accent', background: true,
  })
  deck.slides[0]!.elements.push({
    type: 'box', id: 'orphan-duplicate', morphId: 'lonely', x: 208, y: 856, width: 64, height: 64, fill: 'accent', background: true,
  })
  const report = checkDeck(deck, '/virtual/morph.tsx')
  assert.ok(report.warnings.some((item) => item.ruleId === 'morph/duplicate-on-slide' && item.elementId === 'orphan-duplicate'))
  assert.ok(report.warnings.some((item) => item.ruleId === 'morph/unused-id' && item.elementId === 'orphan'))
})

test('linter validates emphasis, exit, starts, triggers, and paragraph builds', () => {
  const slide = {
    id: 'motion-groups',
    title: 'Motion groups',
    backgroundColor: 'dominant' as const,
    elements: [
      {
        type: 'text' as const,
        id: 'headline',
        text: 'Motion groups',
        role: 'body' as const,
        x: 128, y: 128, width: 800, height: 128, fontSize: 32,
        motion: {
          entrance: { effect: 'fade' as const, start: 'on-hover' as never, trigger: 'missing' },
          emphasis: { effect: 'bogus' as never, delay: 1200, duration: 600 },
          exit: { effect: 'bogus' as never, direction: 'diagonal' as never },
        },
      },
      {
        type: 'box' as const,
        id: 'bad-paragraph',
        x: 128, y: 320, width: 64, height: 64, fill: 'accent' as const,
        motion: { byParagraph: true },
      },
      {
        type: 'text' as const,
        id: 'late-paragraph',
        text: 'First\nSecond',
        role: 'body' as const,
        x: 128, y: 448, width: 640, height: 128, fontSize: 28,
        motion: { entrance: { effect: 'rise', delay: 900, duration: 400, stagger: 500 }, byParagraph: true },
      },
    ],
  }
  const report = checkDeck(
    { schema: 'vesp/v1', title: 'Motion groups', theme: THEMES.obsidian, slides: [slide] },
    '/virtual/groups.json',
  )
  const rules = [...report.errors, ...report.warnings].map((finding) => finding.ruleId)
  for (const rule of [
    'motion/start', 'motion/trigger', 'motion/emphasis-effect', 'motion/timing',
    'motion/exit-effect', 'motion/direction', 'motion/by-paragraph', 'motion/stagger',
  ]) assert.ok(rules.includes(rule), `${rule} missing from ${rules.join(', ')}`)
})
