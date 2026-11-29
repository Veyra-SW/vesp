import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import { loadDeck } from '../src/contract/loader.js'
import { verifyBrowserDeck } from '../src/engine/export.js'

test('browser renderer visits all frames without console errors', async () => {
  const { deck, directory } = await loadDeck(path.resolve('examples/flagship/deck.tsx'))
  const result = await verifyBrowserDeck(deck, directory)
  assert.equal(result.slides, 8)
  assert.deepEqual(result.stage, { width: 1920, height: 1080 })
  assert.deepEqual(result.consoleErrors, [])
  assert.deepEqual(result.pageErrors, [])
})

test('motion showcase renders deterministic morphs, builds, and loops', async () => {
  const { deck, directory } = await loadDeck(path.resolve('examples/motion-showcase/deck.tsx'))
  const result = await verifyBrowserDeck(deck, directory)
  assert.equal(result.slides, 8)
  assert.deepEqual(result.consoleErrors, [])
  assert.deepEqual(result.pageErrors, [])
})
