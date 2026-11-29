# Vesp deck contract

## Canvas and units

- Canvas: 1920 × 1080 px, 16:9.
- Position and size: pixels.
- Typography: points (PowerPoint-native). In the browser, one point is rendered as two pixels at the reference 1920 px width.
- Safe area: 80 px on every edge.
- Geometry grid: 8 px.
- Text fit: estimated line height must fit the element box.
- Colors: OKLCH palette tokens.

## Deck schema

A deck has `schema: "vesp/v1"`, a title, one theme, and ordered slides. Each slide has a stable ID, a visible title of no more than eight words, a background token, and ordered elements. Element IDs are stable within a slide. Shared IDs are stable across adjacent slides: author them as `layoutId` in TSX or JSON, and the loaders canonicalize them to `morphId`. `<MorphElement layoutId="hero">` is TSX shorthand for a `Box` with a shared identity.

Optional motion fields extend the same schema without a version bump:

```json
{
  "transition": "zoom",
  "duration": 1500,
  "slideMotion": { "direction": "right", "easing": "out-expo" },
  "elements": [
    {
      "id": "headline",
      "motion": {
        "entrance": { "effect": "words", "delay": 100, "stagger": 90, "duration": 700 }
      }
    },
    {
      "id": "hero",
      "morphId": "hero",
      "morph": {
        "duration": 1100,
        "easing": "out-expo",
        "properties": ["x", "y", "scale", "opacity"]
      },
      "motion": {
        "entrance": { "effect": "scale", "delay": 120, "duration": 900, "start": "on-click" },
        "emphasis": { "effect": "pulse", "delay": 1100, "duration": 480, "start": "after-previous" },
        "exit": { "effect": "fly-out", "delay": 1400, "duration": 280, "direction": "right" },
        "ambient": { "effect": "float", "period": 3600, "amplitude": 18 },
        "path": {
          "keyframes": [{ "at": 0, "x": -16 }, { "at": 0.5, "x": 16 }, { "at": 1, "x": -16 }],
          "repeat": true,
          "period": 5200,
          "start": "with-previous"
        }
      }
    }
  ]
}
```

## Morph semantics

For every element with `morphId: "hero-card"` (or the `layoutId` alias), Vesp writes the OpenXML non-visual name `!!hero-card`. The destination slide carries `<p159:morph option="byObject"/>` inside `mc:AlternateContent`, with `p14:dur` and a `p:fade` fallback for older readers. PowerPoint matches those names and interpolates like-for-like object containers.

The browser uses the same identity for a pure FLIP flight. `src/engine/flip.ts` pairs adjacent slides, samples authored 1920 × 1080 geometry with the flight easing, and returns a translate/scale/rotate/opacity frame. No DOM rectangle participates, so `__vespSeek(index, ms)` is deterministic. `morph.duration` defaults to 86% of the destination slide; `morph.easing` defaults to `out-expo`; `morph.properties` defaults to `x`, `y`, `scale`, `rotate`, `opacity`, `borderRadius`, and `color`. Duplicate names on one slide are ambiguous and lint as warnings; one-slide uses and non-adjacent repeats lint as warnings.

## Motion vocabulary

- Slide transitions: `none`, `cut`, `fade`, `morph`, `push`, `slide`, `wipe`, `reveal`, `cover`, `zoom`, `flip`, `rise`, `depth`, `curtain`, `dissolve`, `glitch`.
- Entrance effects: `none`, `fade`, `rise`, `fall`, `slide-left`, `slide-right`, `slide-up`, `slide-down`, `scale`, `pop`, `zoom`, `blur`, `flip`, `reveal`, `wipe`, `words`, `chars`, `typewriter`, `drift`.
- Emphasis effects: `none`, `pulse`, `spin`, `teeter`, `grow`, `blink`.
- Exit effects: `none`, `fade`, `fly-out`, `wipe`, `zoom`, `disappear`.
- Ambient effects: `none`, `float`, `pulse`, `spin`, `orbit`, `sway`, `breathe`, `shimmer`.
- Start modes: `on-click`, `with-previous`, `after-previous`.
- Easings: `linear`, `ease`, `ease-in`, `ease-out`, `ease-in-out`, `out-expo`, `out-quint`, `out-cubic`, `in-out-cubic`, `spring`, `snap`.
- Directions: `left`, `right`, `up`, `down`.
- Timeline: 120–8000 ms; default 1100 ms. Timing values are milliseconds.

Entrances take `effect`, `delay`, `duration`, `easing`, `distance`, `stagger`, `start`, `trigger`, and an optional `from` transform. Emphasis takes `effect`, `delay`, `duration`, `easing`, `repeat`, `start`, and `trigger`; exits take `effect`, `delay`, `duration`, `direction`, `easing`, `start`, and `trigger`. `start` maps to the PowerPoint Animation Pane Start field; an omitted `start` defaults to `after-previous` so builds play automatically on slide entry. `trigger` names another element on the slide for PowerPoint's "On Click of" interactive sequence. `byParagraph: true` on a text element builds each line separately (`p:bldP`), and `words`/`chars` entrances emit `p:iterate` for word and letter builds. Paths take two or more keyframes with strictly increasing `at` values from 0 to 1; `repeat` and `period` make them loop. Ambient effects take `period` and `amplitude`. Every visual state is a pure function of the slide clock: no CSS animation, wall-clock layout, network asset, or viewport-dependent value is allowed to affect a render. Triggers are the one intentional exception in live preview: clicking a trigger seeks the clock to that effect's window; deterministic exports play every effect on the timeline.

## Linter report

```json
{
  "ok": true,
  "file": "/project/deck.tsx",
  "summary": { "slides": 8, "errors": 0, "warnings": 0 },
  "errors": [],
  "warnings": []
}
```

Each finding includes `ruleId`, `severity`, absolute `file`, 1-based `slide`, `elementId`, `message`, and `fix`. Global theme findings use slide 1 and element `$theme`; slide-wide copy findings use `$slide-copy`.
