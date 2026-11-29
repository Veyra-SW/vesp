# Kinetic engine and dual-mode export

This document records the kinetic engine built after the Morph/FLIP core landed in `src/engine/flip.ts`. The contract stays single-source: authors never choose an export renderer or a second motion vocabulary. The mode is a build-time output flag.

## Implemented contract

- `src/contract/motion.ts` owns `MorphSpec`, `KINETIC_MODES`, `SPRING_PRESETS`, `KineticSpec`, `GlassSpec`, and their normalizers.
- `src/contract/camera.ts` owns `CameraSpec` (`x`, `y`, `zoom`, `rotate`) with defaults `{ x: 960, y: 540, zoom: 1, rotate: 0 }`.
- `src/contract/types.ts` accepts `layoutId`/`morph`, `camera`, `kinetic`, and `glass`; loaders canonicalize them to `morphId` and validated specs.
- `src/contract/components.tsx` exports `<MorphElement layoutId="…">`, `<Camera>`, `<KineticText>`, and `<GlassCard>`.
- `src/engine/flip.ts` pairs adjacent slides by shared key and samples FLIP frames from authored canvas geometry.
- `src/engine/camera.ts` interpolates pan/zoom/rotation on the shortest arc and projects authored boxes into canvas coordinates.
- `src/engine/kinetic.ts` samples a damped second-order step response per token from the contract-owned spring constants.
- `src/engine/browser.ts` renders all of the above synchronously from `__vespSeek(index, ms)`.
- `src/engine/pptx.ts` is the facade: `native` writes editable OpenXML, `hybrid` embeds a 60 fps video background with hidden editable text overlays, and `auto` chooses hybrid only when needed and available.

## File layout

```text
src/engine/
  flip.ts               # pure FLIP pairing and sampling
  camera.ts             # virtual camera state, interpolation, coordinate projection
  kinetic.ts            # token timing and spring sampling
  browser.ts            # seekable canvas runtime, world layer, kinetic tokens, glass
  pptx.ts               # public facade; mode selection
  pptx/
    native.ts           # Mode B: editable text/shapes/animations/p159 Morph
    hybrid.ts           # Mode A: video background + editable text overlay
    media.ts            # 60 fps frame capture, ffmpeg encoding, deterministic assets
    pptx-animation.ts   # native OOXML timing tree shared by both modes
```

## Virtual camera

`<Camera x y zoom rotate>` is a slide-level directive; values are authored 1920 × 1080 canvas pixels and degrees. The browser applies `translate(center) rotate(angle) scale(zoom) translate(-focus)` to a `.world` layer, interpolating from the previous slide's camera across the transition. Native PowerPoint uses the settled camera at the end of each slide and projects every element box to editable, axis-aligned geometry. Slides adjacent to a moving camera are captured in hybrid mode so the transition itself keeps fidelity.

## Spring typography

`<KineticText mode="word|char|line" spring="snappy|smooth">` serializes to a text element with a `kinetic` spec. `SPRING_PRESETS` holds the damping ratio and undamped angular frequency; both renderers evaluate the same closed-form step response, so a token's opacity, lift, and scale are a pure function of the slide clock. `duration`, `stagger`, `delay`, and `distance` are optional and normalized. The linter warns when a build exceeds the slide timeline.

## Glass cards

`<GlassCard>` and `glass` on a box or shape add `blur`, `opacity`, and `border` to the element. The browser renders backdrop blur with a color-mixed translucent tint and a specular border. PowerPoint has no backdrop filter, so native mode approximates with translucent fill and a white outline. Glass alone never flags a slide for hybrid capture: a video background would paint the text underneath the editable overlays, so glass stays native in every mode.

## Build modes

```sh
vesp build deck.tsx --mode native   # editable OpenXML (default)
vesp build deck.tsx --mode hybrid   # 60 fps video background + editable overlays
vesp build deck.tsx --mode auto     # hybrid when needed, native fallback with stderr note
```

Hybrid mode captures each flagged slide at 60 fps and 1920 × 1080 from the seekable runtime and encodes an H.264 MP4 with `ffmpeg`. `__vespSeek(index, ms)` is a pure function of slide and time: capture starts on the first frame of the incoming transition (the previous slide's settled frame) and plays through the full camera interpolation, morph flight, and element builds before holding the settled frame at the end. Leading settled holds were removed because they made the transition flash by before the video settled. `pptxgenjs` embeds that video and its PNG poster; the OOXML patch adds `<p:cmd cmd="play">` with `repeatCount="indefinite"` for autoplay and looping. Media assets use content-derived names so the same deck produces the same files. If Playwright/Chromium or ffmpeg is missing, `auto` falls back to native PPTX with a stderr limitation and `hybrid` fails with an install hint.

## Acceptance criteria

- One deck file produces either mode without contract changes.
- Every exported frame is a pure function of `(slide index, milliseconds)`; no wall-clock, network, or viewport value leaks in.
- `vesp check` rejects invalid motion, unpaired or duplicated morph keys, low contrast, overlap, invalid camera/kinetic specs, builds outside the timeline, and more than 35 words per slide before either exporter runs.
- Hybrid mode keeps editable overlay text; native mode keeps all native text, shapes, and animation rows.
- Generated PPTX passes OOXML markup checks for `mc:AlternateContent`, `p159:morph`, `p:fade`, unique shape ids, and shared `!!<morphId>` object names.

## Verification

`npm run typecheck`, `npm test`, and `npm run build` are the gate. `tests/kinetic.test.ts` covers camera projection and interpolation, spring token timing, contract serialization, browser rendering, hybrid detection, and native kinetic fallback. Full hybrid capture is exercised with the local Playwright Chromium and ffmpeg toolchain.
