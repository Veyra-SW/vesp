import assert from 'node:assert/strict'
import React from 'react'
import test from 'node:test'
import { Deck, MorphElement, Slide, THEMES, deckFromJsx, normalizeDeck } from '../src/contract/index.js'
import { normalizeMorphSpec } from '../src/contract/motion.js'
import { buildMorphFlights, sampleFlip } from '../src/engine/flip.js'

test('MorphElement serializes as a box with a shared layoutId', () => {
  const deck = deckFromJsx(React.createElement(
    Deck,
    { title: 'Morph element', theme: THEMES.obsidian },
    React.createElement(
      Slide,
      { id: 'a', title: 'Opening' },
      React.createElement(MorphElement, {
        layoutId: 'hero-orb',
        x: 128,
        y: 128,
        width: 320,
        height: 320,
        fill: 'accent',
        shape: 'ellipse',
      }),
    ),
  ))
  const element = deck.slides[0]?.elements[0]
  assert.equal(element?.type, 'box')
  assert.equal(element?.morphId, 'hero-orb')
  assert.equal(element?.layoutId, undefined)
})

test('layoutId canonicalizes to morphId and normalizes morph tuning', () => {
  const deck = normalizeDeck({
    slides: [
      {
        id: 'a',
        elements: [
          {
            id: 'orb-a',
            type: 'Box',
            layoutId: 'hero-orb',
            x: 100,
            y: 100,
            width: 100,
            height: 100,
            fill: 'accent',
            shape: 'ellipse',
            morph: { duration: 900, easing: 'linear', properties: ['opacity', 'bogus'] },
          },
        ],
      },
    ],
  })
  const element = deck.slides[0].elements[0]
  assert.equal(element.morphId, 'hero-orb')
  assert.equal(element.layoutId, undefined)
  assert.deepEqual(element.morph, {
    duration: 900,
    easing: 'linear',
    properties: ['opacity'],
  })
})

test('normalizeMorphSpec keeps valid values and drops unsupported names', () => {
  assert.deepEqual(
    normalizeMorphSpec({
      duration: -1,
      easing: 'not-a-curve',
      properties: ['x', 'nope', 'color'],
    }),
    { properties: ['x', 'color'] },
  )
  assert.equal(normalizeMorphSpec({ duration: 620, easing: 'snap' })?.duration, 620)
})

test('buildMorphFlights matches authored layoutId pairs and preserves direction', () => {
  const deck = normalizeDeck({
    slides: [
      {
        id: 'a',
        elements: [
          {
            id: 'source-box',
            type: 'Box',
            layoutId: 'hero-orb',
            x: 100,
            y: 100,
            width: 100,
            height: 100,
            fill: 'accent',
            shape: 'ellipse',
          },
        ],
      },
      {
        id: 'b',
        duration: 1400,
        elements: [
          {
            id: 'target-box',
            type: 'Box',
            layoutId: 'hero-orb',
            x: 500,
            y: 300,
            width: 200,
            height: 200,
            fill: 'secondary',
            shape: 'ellipse',
          },
        ],
      },
    ],
  })

  const forward = buildMorphFlights(deck)
  assert.equal(forward.length, 1)
  assert.equal(forward[0]?.sourceId, 'source-box')
  assert.equal(forward[0]?.targetId, 'target-box')
  assert.equal(forward[0]?.layoutId, 'hero-orb')
  assert.equal(forward[0]?.duration, 1204)

  const reversed = normalizeDeck({
    slides: [deck.slides[1]!, deck.slides[0]!],
  })
  const backward = buildMorphFlights(reversed)
  assert.equal(backward.length, 1)
  assert.equal(backward[0]?.sourceId, 'target-box')
  assert.equal(backward[0]?.targetId, 'source-box')
})

test('sampleFlip inverts destination geometry at t=0 and settles at t=1', () => {
  const flight = buildMorphFlights(normalizeDeck({
    slides: [
      {
        id: 'a',
        elements: [
          {
            id: 'a',
            type: 'Box',
            layoutId: 'k',
            x: 100,
            y: 100,
            width: 100,
            height: 100,
            fill: 'accent',
            shape: 'ellipse',
          },
        ],
      },
      {
        id: 'b',
        elements: [
          {
            id: 'b',
            type: 'Box',
            layoutId: 'k',
            x: 500,
            y: 300,
            width: 200,
            height: 200,
            fill: 'secondary',
            shape: 'ellipse',
          },
        ],
      },
    ],
  }))[0]!

  const start = sampleFlip(flight, 0)
  const middle = sampleFlip(flight, 0.5)
  const end = sampleFlip(flight, 1)
  assert.equal(start.x, -400)
  assert.equal(start.y, -200)
  assert.equal(start.scaleX, 0.5)
  assert.equal(start.scaleY, 0.5)
  assert.equal(end.x, 0)
  assert.equal(end.y, 0)
  assert.equal(end.scaleX, 1)
  assert.equal(end.scaleY, 1)
  assert.ok(middle.x > -400 && middle.x < 0)
  assert.ok(middle.y > -200 && middle.y < 0)
})
