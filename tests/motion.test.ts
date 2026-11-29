import assert from 'node:assert/strict'
import path from 'node:path'
import test from 'node:test'
import {
  AMBIENT_EFFECTS,
  EMPHASIS_EFFECTS,
  EASING_CURVES,
  ENTRANCE_EFFECTS,
  EXIT_EFFECTS,
  MOTION_DIRECTIONS,
  MOTION_EASINGS,
  MOTION_PRESETS,
  MOTION_STARTS,
  SLIDE_TRANSITIONS,
  easingCurve,
  isEmphasisEffect,
  isExitEffect,
  isMotionStart,
  motionReference,
  normalizeElementMotion,
  normalizeSlideMotion,
} from '../src/contract/motion.js'
import { THEMES } from '../src/contract/themes.js'
import { loadDeck } from '../src/contract/loader.js'
import { checkDeck } from '../src/linter/index.js'
import { PPTX_TRANSITION_MAP } from '../src/engine/pptx.js'

test('motion vocabulary is complete and easings have CSS curves', () => {
  assert.equal(SLIDE_TRANSITIONS.length, 16)
  assert.equal(ENTRANCE_EFFECTS.length, 19)
  assert.equal(AMBIENT_EFFECTS.length, 8)
  assert.equal(MOTION_STARTS.length, 3)
  assert.equal(EMPHASIS_EFFECTS.length, 6)
  assert.equal(EXIT_EFFECTS.length, 6)
  assert.equal(MOTION_EASINGS.length, 11)
  assert.equal(MOTION_DIRECTIONS.length, 4)
  assert.ok(isMotionStart('after-previous'))
  assert.ok(isEmphasisEffect('pulse'))
  assert.ok(isExitEffect('fly-out'))
  assert.equal(isMotionStart('on-hover'), false)
  for (const easing of MOTION_EASINGS) assert.ok(EASING_CURVES[easing])
  assert.equal(easingCurve(undefined), 'cubic-bezier(0.16, 1, 0.3, 1)')
})

test('motion normalizers keep valid fields and reject unsupported names', () => {
  const motion = normalizeElementMotion({
    entrance: { effect: 'words', delay: 120, stagger: 90, easing: 'spring', from: { x: 24 } },
    ambient: { effect: 'float', period: 3600, amplitude: 18 },
    path: { keyframes: [{ at: 0, x: -16 }, { at: 1, x: 16 }], repeat: true, period: 5200 },
  })
  assert.equal(motion?.entrance?.effect, 'words')
  assert.equal(motion?.entrance?.stagger, 90)
  assert.equal(motion?.entrance?.from?.x, 24)
  assert.equal(motion?.ambient?.effect, 'float')
  assert.equal(motion?.path?.keyframes.length, 2)
  assert.equal(normalizeElementMotion({ entrance: { effect: 'bogus' } }), undefined)
  assert.equal(normalizeSlideMotion({ direction: 'diagonal' }), undefined)
  assert.deepEqual(normalizeSlideMotion({ direction: 'left', easing: 'snap' }), { direction: 'left', easing: 'snap' })
})

test('motion normalizers keep emphasis, exit, starts, triggers, and paragraph builds', () => {
  const motion = normalizeElementMotion({
    entrance: { effect: 'fade', delay: 120, start: 'after-previous', trigger: 'cta' },
    emphasis: { effect: 'pulse', delay: 700, duration: 480, repeat: 'indefinite', start: 'with-previous' },
    exit: { effect: 'fly-out', delay: 1200, duration: 400, direction: 'up', trigger: 'cta' },
    path: { keyframes: [{ at: 0, x: 0 }, { at: 1, x: 64 }], period: 1400, start: 'on-click' },
    byParagraph: true,
  })
  assert.equal(motion?.entrance?.start, 'after-previous')
  assert.equal(motion?.entrance?.trigger, 'cta')
  assert.equal(motion?.emphasis?.effect, 'pulse')
  assert.equal(motion?.emphasis?.repeat, 'indefinite')
  assert.equal(motion?.exit?.effect, 'fly-out')
  assert.equal(motion?.exit?.direction, 'up')
  assert.equal(motion?.path?.start, 'on-click')
  assert.equal(motion?.byParagraph, true)
  assert.equal(normalizeElementMotion({ emphasis: { effect: 'bogus' } })?.emphasis, undefined)
  assert.equal(normalizeElementMotion({ exit: { effect: 'bogus' } })?.exit, undefined)
  assert.equal(normalizeElementMotion({ entrance: { effect: 'fade', start: 'on-hover' } })?.entrance?.start, undefined)
})

test('motion reference lists all vocabulary and resolves presets', () => {
  const reference = motionReference()
  for (const name of ['morph', 'typewriter', 'shimmer', 'pulse', 'fly-out', 'after-previous', 'out-expo', 'cinematic-zoom']) {
    assert.ok(reference.includes(name), reference)
  }
  assert.match(motionReference('morph-reveal'), /transition="morph"/)
  assert.match(motionReference('spring'), /overshoot/)
  assert.match(motionReference('after-previous'), /Chains automatically/)
  assert.match(motionReference('unknown-effect'), /Unknown motion topic/)
  assert.equal(MOTION_PRESETS.length, 6)
})

test('flagship TSX carries slide direction and easing through the loader', async () => {
  const { deck } = await loadDeck(path.resolve('examples/flagship/deck.tsx'))
  assert.deepEqual(deck.slides[0]?.slideMotion, { direction: 'up', easing: 'out-expo' })
  assert.equal(deck.slides[0]?.transition, 'dissolve')
  assert.equal(deck.slides[1]?.transition, 'zoom')
  assert.equal(deck.slides[4]?.duration, 1800)
})

test('linter reports invalid motion names and out-of-timeline builds', () => {
  const slide = {
    id: 'bad-motion',
    title: 'Motion check',
    backgroundColor: 'dominant' as const,
    elements: [{
      type: 'text' as const,
      id: 'headline',
      text: 'Motion check',
      role: 'title' as const,
      x: 128, y: 128, width: 800, height: 128, fontSize: 48,
      motion: { entrance: { effect: 'bogus' as never, delay: 1400 } },
    }],
  }
  const report = checkDeck({ schema: 'vesp/v1', title: 'Motion check', theme: THEMES.obsidian, slides: [slide] }, '/virtual/motion.json')
  const rules = [...report.errors, ...report.warnings].map((finding) => finding.ruleId)
  assert.ok(rules.includes('motion/entrance-effect'), rules.join(', '))
  assert.ok(rules.includes('motion/timing'), rules.join(', '))
})

test('PowerPoint transition map covers every browser transition', () => {
  assert.deepEqual(Object.keys(PPTX_TRANSITION_MAP).sort(), [...SLIDE_TRANSITIONS].sort())
  assert.equal(PPTX_TRANSITION_MAP.morph, '<p159:morph option="byObject"/>')
  assert.equal(PPTX_TRANSITION_MAP.zoom, '<p159:morph option="byObject"/>')
  assert.equal(PPTX_TRANSITION_MAP.push, '<p:push dir="{dir}"/>')
})
