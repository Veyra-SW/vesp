import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import JSZip from 'jszip'
import { PRO_LAYOUTS, proDeck } from '../src/pro/layouts.js'
import type { ProSlideContent } from '../src/pro/layouts.js'
import { buildPptx, hybridSlideIndexes } from '../src/engine/pptx.js'
import { checkDeck } from '../src/linter/index.js'

const allLayoutSlides: ProSlideContent[] = [
  { layout: 'cover', eyebrow: 'Review', title: 'Quiet systems', subtitle: 'One contract. Every slide.', author: 'VEYRA LABS' },
  { layout: 'agenda', title: 'Today', items: ['Context', 'Decision', 'Next steps'] },
  { layout: 'bullets', title: 'Proof', bullets: ['Measured type', 'No overlap', 'Editable output'] },
  { layout: 'two-column', title: 'Approach', columns: [
    { label: 'Build', body: 'Content in. Geometry out.' },
    { label: 'Review', body: 'Checked before export.' },
  ] },
  { layout: 'metrics', title: 'Signals', metrics: [
    { value: '92%', label: 'On-time delivery' },
    { value: '4.8', label: 'Review score' },
    { value: '18', label: 'Teams enabled' },
  ] },
  { layout: 'timeline', title: 'Path', items: ['Discover', 'Design', 'Deliver'] },
  { layout: 'table', title: 'Compare', headers: ['Option', 'Effort', 'Result'], rows: [
    ['Native', 'Low', 'Editable'],
    ['Hybrid', 'Medium', 'Cinematic'],
  ] },
  { layout: 'quote', quote: 'Clarity is the interface.', attribution: 'Design review' },
  { layout: 'statement', title: 'One contract', body: 'Every surface stays in brief.' },
  { layout: 'closing', title: 'Next step', body: 'Send the content file.', author: 'VEYRA LABS', note: 'Clean by default.' },
]

test('all ten professional layouts produce lint-clean decks', () => {
  const deck = proDeck({
    title: 'Professional deck',
    author: 'VEYRA LABS',
    theme: 'studio-light',
    glass: 'soft',
    slides: allLayoutSlides,
  })
  const report = checkDeck(deck, 'pro.test')
  assert.deepEqual(report.errors, [])
  assert.deepEqual(report.warnings, [])
  assert.equal(deck.slides.length, PRO_LAYOUTS.length)
  assert.deepEqual(deck.slides.map((slide) => slide.archetype), PRO_LAYOUTS.map((layout) => `pro-${layout.id}`))
  for (const slide of deck.slides) {
    const foreground = slide.elements.filter((element) => !element.background)
    for (const element of foreground) {
      assert.ok(element.x >= 80 && element.y >= 80, `${element.id} starts inside the safe margin`)
      assert.ok(element.x + element.width <= 1840, `${element.id} ends inside the safe margin`)
      assert.ok(element.y + element.height <= 1000, `${element.id} ends inside the safe margin`)
    }
  }
})

test('professional layouts reject incomplete content instead of guessing', () => {
  assert.throws(
    () => proDeck({ title: 'Incomplete', slides: [{ layout: 'metrics', title: 'Signals', metrics: [{ value: '92%', label: 'On time' }] }] }),
    /needs 2 to 4 entries/,
  )
  assert.throws(
    () => proDeck({ title: 'Incomplete', slides: [{ layout: 'two-column', title: 'Approach', columns: [{ label: 'Only', body: 'One column' }] }] }),
    /needs exactly 2 entries/,
  )
  assert.throws(
    () => proDeck({ title: 'Incomplete', slides: [{ layout: 'table', title: 'Compare', headers: ['A', 'B'], rows: [['Only one']] }] }),
    /same number of cells/,
  )
})

test('soft and blur glass both stay native, so PowerPoint never duplicates text', async () => {
  const soft = proDeck({ title: 'Soft panels', glass: 'soft', slides: [{ layout: 'bullets', title: 'Soft panel', bullets: ['Quiet rows'] }] })
  assert.deepEqual(hybridSlideIndexes(soft), [])
  const blur = proDeck({ title: 'Blur panels', glass: 'blur', slides: [{ layout: 'bullets', title: 'Blur panel', bullets: ['Frosted rows'] }] })
  assert.deepEqual(hybridSlideIndexes(blur), [])
  const panel = blur.slides[0]!.elements.find((element) => element.type === 'box' && Boolean(element.glass))
  assert.ok(panel && panel.type === 'box' && panel.glass?.blur === 12)

  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'vesp-pro-glass-'))
  const output = path.join(directory, 'glass.pptx')
  await buildPptx(blur, { directory, output, mode: 'auto' })
  const zip = await JSZip.loadAsync(await fs.readFile(output))
  const slideXml = await zip.file('ppt/slides/slide1.xml')!.async('string')
  assert.doesNotMatch(slideXml, /<a:videoFile/)
  assert.doesNotMatch(slideXml, /cmd="play"/)
  const authoredText = blur.slides[0]!.elements.filter((element) => element.type === 'text').length
  assert.equal((slideXml.match(/<a:t>/g) ?? []).length, authoredText)
})
