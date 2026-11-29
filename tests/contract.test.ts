import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { Deck, deckFromJsx, loadDeck, normalizeDeck, THEMES } from '../src/contract/index.js'
import { checkDeck } from '../src/linter/index.js'

test('loads the flagship TSX deck as eight contract slides', async () => {
  const loaded = await loadDeck(path.resolve('examples/flagship/deck.tsx'))
  assert.equal(loaded.deck.schema, 'vesp/v1')
  assert.equal(loaded.deck.slides.length, 8)
  assert.equal(loaded.deck.slides[1]?.elements.find((element) => element.id === 'hero-card')?.morphId, 'hero-card')
  const metric = loaded.deck.slides[2]?.elements.find((element) => element.id === 'signals-main-value')
  assert.equal(metric?.type === 'text' && metric.tabularNumbers, true)
})

test('normalizes JSON defaults deterministically', () => {
  const deck = normalizeDeck({
    title: 'A measured story',
    slides: [{ title: 'Opening', elements: [{ type: 'text', text: 'Opening', x: 128, y: 128, width: 640, height: 96, role: 'title', fontSize: 48 }] }],
  })
  assert.equal(deck.schema, 'vesp/v1')
  assert.equal(deck.theme.mode, 'obsidian')
  assert.equal(deck.slides[0]?.id, 'slide-1')
  assert.equal(deck.slides[0]?.elements[0]?.id, 'text-1')
  assert.equal(deck.slides[0]?.backgroundColor, 'dominant')
  assert.equal(checkDeck(deck, '/virtual/deck.json').summary.errors, 0)
})

test('JSX component markers stay inert until the loader serializes them', () => {
  const value = { type: Deck, props: { title: 'One frame', theme: THEMES.obsidian, children: [] } }
  const deck = deckFromJsx(value)
  assert.equal(deck.title, 'One frame')
  assert.equal(deck.slides.length, 0)
})
