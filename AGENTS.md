# Vesp, for coding agents

This file is the presentation contract. Read it before changing a deck or the Vesp engine. The implementation is divided into **Contract → Archetypes → Linter → MCP**; renderers consume the contract and must not invent a second authoring model.

## Project shape

```text
src/
  contract/     Deck schema, motion vocabulary, TSX components, loader, and normalization
  archetypes/   The twelve motion-native slide patterns
  linter/       Deterministic copy, type, palette, geometry, morph, and motion checks
  engine/       Seekable browser HTML, camera/kinetic maths, and native/hybrid OpenXML compilation
  mcp/          JSON-RPC stdio server and the five agent tools
  cli.ts        init, blocks, motion, check, build, preview, export, and mcp
examples/
  flagship/     Eight-slide Veyra editorial deck with motion
  motion-showcase/  Eight-slide morph, kinetic text, parallax, and build demo
```

## Authoring shape

A deck is one `Deck` with an ordered list of `Slide` children. Elements are absolute-positioned on a **1920 × 1080** canvas. Coordinates and dimensions use pixels; text `fontSize` uses points. The browser scales the same canvas to fit the viewport. The PowerPoint renderer maps 144 canvas pixels to one inch on a 13⅓ × 7½ inch widescreen page.

```tsx
import React from 'react'
import { Deck, Slide, Text, Box, THEMES } from '@veyra-labs/vesp'

export default (
  <Deck title="A measured story" theme={THEMES.obsidian}>
    <Slide id="opening" title="A measured story" backgroundColor="dominant" transition="zoom" duration={1400} direction="up">
      <Text id="title" role="title" x={128} y={208} width={960} height={192} fontSize={72} color="ink"
        motion={{ entrance: { effect: 'words', delay: 80, stagger: 80 } }}>
        A measured story
      </Text>
      <Box id="hero" morphId="hero" x={1280} y={240} width={320} height={320} fill="accent" shape="ellipse" background
        motion={{ entrance: { effect: 'scale', delay: 120 }, ambient: { effect: 'float', period: 3600, amplitude: 18 } }} />
    </Slide>
  </Deck>
)
```

A `.json` deck uses the same property names and shape. TSX is loaded at runtime through `tsx`; no React rendering or browser-dependent layout is used to compile a deck. `<Camera x y zoom rotate>` is a slide-level directive in authored canvas pixels; `<KineticText mode="word|char|line" spring="snappy|smooth">` and `<GlassCard blur opacity border>` are element shorthands that serialize to the existing text and box types.

## Clean professional generator

`src/pro/layouts.ts` is a content-to-contract generator, not a second authoring model or renderer. `proDeck(options)` takes a title, theme, glass choice (`none`, `soft`, `blur`), optional motion flag, and an ordered list of content-only slides. It returns an ordinary `Deck` whose geometry, type sizes, and spacing are derived on the 8 px grid inside the 80 px safe margin, then runs `checkDeck()` and throws with copy-ready fixes if any content cannot fit. `vesp layouts` lists the ten clean layouts; `vesp pro content.json -o deck.json` generates the deck, and `--pptx` compiles it through the normal PowerPoint facade. Both glass settings stay native and editable: `blur` adds the contract `glass` spec for the browser, while PowerPoint receives a translucent fill and white outline. Glass never triggers video capture, so text is never duplicated under an editable overlay.

## Design contract the linter enforces

1. **Copy restraint:** at most 35 visible words per slide, at most 8 words in its title, and no em dash (`—`). Text with role `data-label` or `code`, or `excludeFromWordCount`, is excluded from the word cap.
2. **Readable type:** titles are at least 44 pt; body text is at least 24 pt; estimated line height must fit each text box.
3. **Canvas safety:** non-background content stays within the 80 px safe margin; every element box uses the 8 px grid; foreground boxes do not overlap.
4. **Palette:** use one of `obsidian`, `warm-paper`, or `studio-light`; declare one OKLCH accent and a 60/30/10 dominant / secondary / accent allocation. Text uses palette tokens.
5. **Morph integrity:** reuse a shared key on adjacent slides (`layoutId`, canonicalized to `morphId`; `<MorphElement layoutId="…">` is the box shorthand). A one-slide morph or a duplicate ID on one slide is a warning. PowerPoint object names become `!!<morphId>`, and native p159 Morph is emitted inside `mc:AlternateContent` with a `p:fade` fallback.
6. **Determinism:** use local images only. Avoid time-dependent, network-dependent, or viewport-dependent layout values.
7. **Motion integrity:** use contract-owned names for slide `transition`, `duration`, `slideMotion`, and element `motion.entrance`, `motion.emphasis`, `motion.exit`, `motion.path`, `motion.ambient`, and `motion.byParagraph`. Every effect takes contract-owned `start` (`on-click`, `with-previous`, `after-previous`) and `trigger` (an element id on the same slide). An omitted `start` defaults to `after-previous` in PowerPoint, while an explicit `trigger` creates an interactive click sequence. Keep every entrance, staggered build, emphasis, exit, kinetic token build, and loop period inside the slide timeline; keep moving foreground boxes inside the safe margin. Camera `zoom` must be positive; kinetic modes use `word`, `char`, or `line` and springs use `snappy` or `smooth`.

Every finding has an absolute `file`, 1-based `slide`, `elementId`, `ruleId`, and a copy-ready `fix`. `vesp check --json` prints only the JSON report to stdout; diagnostics go to stderr.

## Motion and output

Motion is contract-owned in `src/contract/motion.ts`; renderers and the linter use those names. Slide transitions include `morph`, `zoom`, `push`, `slide`, `wipe`, `reveal`, `cover`, `flip`, `rise`, `depth`, `curtain`, `dissolve`, and `glitch`. Entrances include `fade`, `rise`, `slide-left`, `slide-right`, `pop`, `zoom`, `blur`, `flip`, `reveal`, `wipe`, `words`, `chars`, `typewriter`, and `drift`. Emphasis includes `pulse`, `spin`, `teeter`, `grow`, and `blink`; exits include `fade`, `fly-out`, `wipe`, `zoom`, and `disappear`. Ambient effects include `float`, `pulse`, `spin`, `orbit`, `sway`, `breathe`, and `shimmer`. Start modes are `on-click`, `with-previous`, and `after-previous`. The default easing is `out-expo` / `cubic-bezier(0.16, 1, 0.3, 1)`; all timelines are deterministic and honor `prefers-reduced-motion`.

The browser renderer is seek-safe: every visual state is a pure function of `__vespSeek(index, milliseconds)`. Morph-matched objects travel between their old and new bounds while the rest of the slide cross-fades. A `.world` layer applies the interpolated virtual camera; kinetic tokens use the same spring constants as PowerPoint's fallback builds; glass uses backdrop blur and a specular border. `vesp build --mode native` writes editable PowerPoint text, shapes, images, shared `!!` object names, native Morph or closest mapped transitions, and entrance-build timing, projecting the settled camera into editable geometry. `--mode hybrid` captures camera and kinetic slides at 1920 × 1080 and 60 fps into an embedded MP4 background with hidden editable text overlays; glass slides are never captured because their native translucent panel keeps the text clean and editable. `--mode auto` falls back to native with a stderr note when media encoding is unavailable. Browser output is authoritative for cinematic effects that PowerPoint cannot express. PDF and MP4 exports render the browser deck with headless Chromium; MP4 additionally needs ffmpeg.

## Archetypes

Use `vesp_blocks` or `vesp blocks` before drawing a slide by hand. The library contains `cover-editorial`, `morph-zoom-reveal`, `bento-kpi-grid`, `split-device-showcase`, `timeline-glide`, `comparison-matrix`, `quote-monument`, `closing-lockup`, `cinematic-zoom`, `kinetic-statement`, `parallax-orbit`, and `build-sequence`. Every archetype carries motion-native default transitions, durations, and entrances. Archetypes are slide data, not a separate renderer; change content first, then adjust geometry only when the linter still passes.

## MCP workflow

1. Call `vesp_quick` for the short contract.
2. Call `vesp_blocks` when composing a layout; call `vesp_motion` for presets and effect details.
3. Call `vesp_scaffold_deck` to write a complete ten-slide motion-ready JSON starter.
4. Call `vesp_check` and fix every error and warning before building.

Keep `vesp_quick` below 1,500 characters. The MCP server speaks JSON-RPC over stdio; never write status logs to stdout.
