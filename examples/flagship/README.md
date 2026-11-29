# Flagship deck

`deck.tsx` is an eight-slide, native-editable Veyra presentation. It uses the 1920 × 1080 contract, the obsidian OKLCH palette, and two shared-element journeys: `hero-orbit` / `hero-card` for the zoom reveal and `timeline-rail` / `journey-*` for the timeline glide into the comparison matrix.

```sh
node ../../dist/cli.js check deck.tsx --json
node ../../dist/cli.js build deck.tsx --out ../../artifacts/veyra-deterministic-design-engines.pptx
node ../../dist/cli.js preview deck.tsx --port 4173
```

The deck title uses a colon instead of an em dash to satisfy the zero-em-dash copy rule.
