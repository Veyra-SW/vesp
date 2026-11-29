# @veyra-labs/vesp

Deterministic, editable presentations from TSX or JSON. Vesp keeps the slide contract, cinematic motion, browser preview, PowerPoint output, design checks, archetypes, and MCP tools in one small package.

Install the published CLI with `npm install @veyra-labs/vesp`, then run `npx vesp --help`.

## Quick start

```sh
npm install
npm run build
node dist/cli.js check examples/flagship/deck.tsx --json
node dist/cli.js build examples/flagship/deck.tsx
node dist/cli.js preview examples/flagship/deck.tsx --port 4173
```

The package exposes `vesp` as its CLI after install. `vesp init` creates a motion-ready starter project; `vesp build` writes native editable `.pptx` by default, or a fidelity `.pptx` with a 60 fps video background via `--mode hybrid|auto`; `vesp preview` serves the same 1920 × 1080 deck with cinematic transitions; `vesp export --pdf` and `--mp4` use headless Chromium when Playwright is installed. Hybrid builds and MP4 export also require `ffmpeg` on `PATH`.

## Clean professional mode

If you want a polished deck without art-directing pixels, use the content-first generator. Pick one of ten layouts, supply short copy, and Vesp computes the geometry, fits the type, and refuses to emit anything that fails the design contract.

```sh
node dist/cli.js pro --starter content.json
node dist/cli.js pro content.json -o deck.json --pptx review.pptx
node dist/cli.js layouts
```

`theme` accepts `obsidian`, `warm-paper`, or `studio-light`. `glass` accepts `none`, `soft`, or `blur`: both glass settings produce normal editable PowerPoint panels, with `blur` adding true browser backdrop blur in preview and a translucent fill plus white hairline in PowerPoint. No video is used. Motion is off by default. See [`docs/pro-layouts.md`](./docs/pro-layouts.md) and [`examples/pro-demo`](./examples/pro-demo) for the full content format and a ten-slide example. `pro-demo.pptx` uses soft panels; `pro-demo-glass.pptx` uses the glass spec and is still a clean native/editable build.

## Authoring contract

A deck is a `Deck` containing ordered `Slide` elements. Each element uses absolute pixel coordinates on a 1920 × 1080 canvas. Text size is in points. The linter enforces an 80 px safe margin, an 8 px geometry grid, 35 words per slide, 8 words per title, 24 pt body copy, 44 pt titles, estimated text-box fit, and zero em dashes.

```tsx
import React from 'react'
import { Deck, Slide, Text, MorphElement, THEMES } from '@veyra-labs/vesp'

export default (
  <Deck title="A measured story" theme={THEMES.obsidian}>
    <Slide id="opening" title="A measured story" backgroundColor="dominant">
      <Text id="title" role="title" x={128} y={208} width={960} height={192} fontSize={72} color="ink">
        A measured story
      </Text>
      <MorphElement id="hero" layoutId="hero" x={1280} y={240} width={320} height={320} fill="accent" shape="ellipse" background />
    </Slide>
  </Deck>
)
```

Use a matching shared key on the corresponding object in adjacent slides. `layoutId` is the author-facing name; loaders canonicalize it to `morphId`. `<MorphElement layoutId="hero">` is shorthand for a `Box` with a persistent identity, while `Box`, `Text`, `Image`, and `Shape` also accept `morphId` directly. Vesp writes PowerPoint object names as `!!<morphId>` and adds native p159 Morph transitions. Set `tabularNumbers` on KPI text for fixed-width browser numerals.

The palette has five semantic tokens (`dominant`, `secondary`, `accent`, `ink`, `muted`); all colors use OKLCH. `usage: { dominant: 60, secondary: 30, accent: 10 }` records the 60/30/10 balance. Use a single accent token, not one accent per slide.

## Motion contract

Slides own a `transition`, a `duration` in milliseconds, and optional `slideMotion` with `direction` and `easing`. Elements own `motion.entrance`, `motion.emphasis`, `motion.exit`, `motion.path`, `motion.ambient`, and `motion.byParagraph`. Every effect accepts `start` (`on-click`, `with-previous`, `after-previous`) and `trigger` (an element id), which become native PowerPoint start modes and click triggers. An omitted `start` defaults to `after-previous` so PowerPoint builds play automatically; an explicit `trigger` becomes an interactive click sequence. All browser animation state is a pure function of a slide clock, which makes preview, PDF, and MP4 exports seekable and deterministic.

```tsx
<Slide id="reveal" title="One object. New scale." transition="zoom" duration={1500} direction="right">
  <Text id="headline" role="title" x={128} y={160} width={880} height={200} fontSize={52} color="ink"
    motion={{ entrance: { effect: 'words', delay: 100, stagger: 90, easing: 'out-expo' } }}>
    One object. New scale.
  </Text>
  <MorphElement id="hero" layoutId="hero" shape="ellipse" x={1120} y={248} width={560} height={560} fill="accent" background
    morph={{ duration: 1200, easing: 'out-expo', properties: ['x', 'y', 'scale', 'opacity'] }}
    motion={{ entrance: { effect: 'scale', delay: 120, duration: 900 }, ambient: { effect: 'float', period: 3600, amplitude: 18 } }} />
</Slide>
```

Shared elements get a deterministic FLIP flight computed from authored 1920 × 1080 geometry, never from viewport measurement. `morph.properties` can limit the flight to `x`, `y`, `scale`, `rotate`, `opacity`, `borderRadius`, and `color`; omitted settings use 86% of the destination slide duration and `out-expo` easing. Transitions include `morph`, `zoom`, `push`, `wipe`, `curtain`, `depth`, `dissolve`, and `glitch`. The four object-animation groups are entrances (`words`, `chars`, `typewriter`, `rise`, `slide-right`, `pop`, `zoom`, `wipe`), emphasis (`pulse`, `spin`, `teeter`, `grow`, `blink`), exits (`fade`, `fly-out`, `wipe`, `zoom`, `disappear`), and motion paths (custom keyframes). Ambient loops include `float`, `pulse`, `spin`, `orbit`, `sway`, `breathe`, and `shimmer`. Use `vesp motion` or `vesp_motion` for the full vocabulary and named presets. The linter checks unknown names, timing, stagger totals, keyframe order, morph pairs, triggers, kinetic budgets, camera values, and motion outside the safe margin.

## Camera, kinetic type, and glass

```tsx
import { Camera, GlassCard, KineticText } from '@veyra-labs/vesp'

<Slide id="focus" title="A closer look" duration={1600} transition="zoom">
  <Camera x={640} y={420} zoom={1.35} rotate={3} />
  <KineticText id="headline" role="title" x={128} y={216} width={960} height={192} fontSize={56} color="ink"
    mode="word" spring="snappy" delay={80}>
    Motion with intent.
  </KineticText>
  <GlassCard id="panel" x={1248} y={520} width={496} height={320} fill="accent" blur={24} opacity={0.4} />
</Slide>
```

Camera values are authored canvas pixels, not viewport pixels. The browser interpolates the camera across slide transitions; native PowerPoint projects the settled camera into editable geometry. `KineticText` uses contract-owned `snappy` and `smooth` springs for deterministic per-word, per-character, or per-line timing. `GlassCard` adds a browser backdrop blur and specular border; PowerPoint approximates it with translucent fill and a white outline. Glass never triggers video capture, so text is never painted twice. Only virtual cameras and kinetic text need hybrid mode.

## Commands

| Command | Purpose |
| --- | --- |
| `vesp init [directory]` | Scaffold a TSX deck and package scripts |
| `vesp pro --starter [content.json]` | Write a clean-deck content starter |
| `vesp pro [content.json] [-o deck.json] [--pptx file.pptx]` | Generate a lint-clean deck from content only |
| `vesp layouts [name]` | List the ten professional layouts and their content fields |
| `vesp blocks [name]` | List the twelve motion-native slide archetypes |
| `vesp motion [topic]` | Print motion vocabulary, presets, or details for one effect |
| `vesp check [deck] --json` | Return machine-readable findings with file, slide, element, and copy-ready fix |
| `vesp build [deck] --out file.pptx [--mode native\|hybrid\|auto]` | Compile native editable or hybrid video-backed OpenXML |
| `vesp preview [deck] --port 4173` | Serve the deterministic browser deck |
| `vesp export [deck] --pdf [file.pdf]` | Export print-sized PDF using Chromium |
| `vesp export [deck] --mp4 [file.mp4]` | Record deterministic slide transitions using Chromium and ffmpeg |
| `vesp mcp` | Start the stdio MCP server |

## MCP setup

```json
{
  "mcpServers": {
    "vesp": { "command": "npx", "args": ["-y", "@veyra-labs/vesp", "mcp"] }
  }
}
```

The stdio server exposes `vesp_quick`, `vesp_blocks`, `vesp_motion`, `vesp_scaffold_deck`, and `vesp_check`.

## Architecture

Vesp follows the Veyra toolchain boundary: **Contract → Archetypes → Linter → MCP**. The contract owns types, TSX/JSON loading, and shape validation; archetypes provide ready-made slide compositions; the linter emits actionable findings; the MCP layer exposes compact agent tools. The renderer sits beside those layers and consumes only the contract.

Read [`AGENTS.md`](./AGENTS.md) before authoring a deck. `src/pro/layouts.ts` is the content-to-contract generator for clean decks; its output is an ordinary `Deck`, never a parallel renderer. `src/engine/flip.ts` owns pure FLIP geometry; `src/engine/camera.ts` and `src/engine/kinetic.ts` own the virtual camera and spring timing; `src/engine/browser.ts` renders seekable flights; `src/engine/pptx.ts` is the facade for native and hybrid OpenXML handoffs. See [`docs/kinetic-engine.md`](./docs/kinetic-engine.md) for the kinetic engine and dual-mode exporter. The twelve agency-ready blocks are in `src/archetypes`; `examples/flagship` is an eight-slide editorial deck and `examples/motion-showcase` demonstrates morph flights, kinetic text, parallax loops, and staggered builds. `examples/masterpiece` is a twelve-slide, lint-clean showpiece that combines morph flights, curtain and depth transitions, kinetic statements, staged KPI builds, parallax loops, an emphatic KPI pulse, a travelling motion-path tracer with a fly-out, a by-paragraph principle build, and a click-triggered reveal into one continuous story.

```sh
node dist/cli.js check examples/masterpiece/deck.tsx --json
node dist/cli.js build examples/masterpiece/deck.tsx --out artifacts/masterpiece.pptx
node dist/cli.js export examples/masterpiece/deck.tsx --mp4 artifacts/masterpiece.mp4
```

## Exports

PowerPoint shapes and text remain editable. The build patches the generated OpenXML package to set shared object names (`!!hero-card`) and unique shape ids, add native `<p159:morph option="byObject"/>` inside `mc:AlternateContent` with a `p:fade` fallback and `p14:dur`, map other transition presets to native OOXML effects, and emit a real PowerPoint timing tree: entrance, emphasis, exit, and motion-path rows with `presetID`/`presetClass`/`grpId`/`nodeType`, `p:bldP` paragraph builds, `p:iterate` word and letter builds, and `interactiveSeq` click triggers. Decorative shapes are written before foreground text so text is never covered, and effects without an explicit start use PowerPoint's After Previous mode. In hybrid mode, flagged slides get a deterministic 1920 × 1080, 60 fps MP4 background with a static poster and autoplay/loop timing; editable text overlays remain in the package with alpha-zero fills. Browser HTML embeds the Inter variable font and local image assets so preview rendering does not depend on a third-party request.

The browser runtime exposes `__vespSetSlide`, `__vespGoToSlide`, `__vespSeek(index, ms)`, `__vespPause(boolean)`, and `__vespState`. Exports seek to fixed clock values, so a frame rendered twice is identical. PowerPoint is the editable handoff; the browser remains authoritative for cinematic effects that OOXML cannot express.

PDF/MP4 export is optional at install time. If Chromium is missing, run `npx playwright install chromium`. If video export is selected, install `ffmpeg` separately.
