import assert from 'node:assert/strict'
import test from 'node:test'
import { ARCHETYPES, createArchetype } from '../src/archetypes/index.js'
import { createScaffoldDeck } from '../src/archetypes/scaffold.js'
import { checkDeck } from '../src/linter/index.js'
import { THEMES } from '../src/contract/themes.js'
import { VESP_QUICK, quickReferenceLength } from '../src/mcp/index.js'

test('all twelve motion-native archetypes pass the design contract', () => {
  assert.equal(ARCHETYPES.length, 12)
  for (const archetype of ARCHETYPES) {
    const slide = createArchetype(archetype.id)
    assert.equal(slide.transition, archetype.transition)
    assert.equal(slide.duration, archetype.duration)
    assert.ok(slide.elements.some((element) => element.motion?.entrance), `${archetype.id} needs an entrance build`)
    const report = checkDeck({ schema: 'vesp/v1', title: slide.title, theme: THEMES.obsidian, slides: [slide] }, `/virtual/${archetype.id}.json`)
    assert.equal(report.summary.errors, 0, `${archetype.id}: ${JSON.stringify(report.errors)}`)
    assert.equal(report.summary.warnings, 0, `${archetype.id}: ${JSON.stringify(report.warnings)}`)
  }
})

test('scaffold creates a clean ten-slide deck with paired morph paths', () => {
  const deck = createScaffoldDeck({ title: 'Veyra — Design Engines', brief: 'A reliable deck engine.' })
  const report = checkDeck(deck, '/virtual/deck.json')
  assert.equal(deck.slides.length, 10)
  assert.equal(deck.title, 'Veyra: Design Engines')
  assert.deepEqual(deck.slides.map((slide) => slide.transition), ['none', 'zoom', 'morph', 'rise', 'wipe', 'morph', 'morph', 'curtain', 'fade', 'reveal'])
  assert.ok(deck.slides.every((slide) => (slide.duration ?? 0) >= 1300))
  assert.equal(report.summary.errors, 0, JSON.stringify(report.errors))
  assert.equal(report.summary.warnings, 0, JSON.stringify(report.warnings))
})

test('vesp_quick remains below 1500 characters', () => {
  assert.equal(quickReferenceLength(), VESP_QUICK.length)
  assert.ok(VESP_QUICK.length < 1500)
})
