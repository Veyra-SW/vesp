# Clean professional decks

Pro mode is a content-to-contract generator. It is not a second renderer: `proDeck()` writes an ordinary Vesp `Deck`, so preview, checks, PDF, MP4, and PowerPoint all consume the same contract. You supply copy; Vesp derives every box, gap, and font size on the 8 px grid inside the 80 px safe margin.

```sh
node dist/cli.js pro --starter content.json --force
node dist/cli.js pro content.json -o deck.json --pptx review.pptx --mode native
node dist/cli.js check deck.json
```

`--mode` accepts `native`, `hybrid`, or `auto`. Native is the default for direct `vesp build`; `vesp pro --pptx` defaults to `auto` for consistency. Glass never triggers video capture, so every pro deck stays fully editable and free of duplicate overlays.

## Content format

```json
{
  "title": "Operating review",
  "subtitle": "A clean, content-first deck",
  "author": "NORTHSTAR / STRATEGY",
  "theme": "studio-light",
  "glass": "soft",
  "motion": false,
  "slides": [
    { "layout": "cover", "title": "Operating review", "subtitle": "Content in. Slides out." },
    { "layout": "metrics", "title": "Signals", "metrics": [
      { "value": "92%", "label": "On-time delivery" },
      { "value": "4.8", "label": "Review score" }
    ] }
  ]
}
```

`theme` is `obsidian`, `warm-paper`, or `studio-light`. `glass` is `none`, `soft`, or `blur`. `motion` is off by default; set it to `true` for a quiet 400 ms content fade.

## Layouts

Run `vesp layouts [name]` for the catalog.

| Layout | Content fields | Limit |
| --- | --- | --- |
| `cover` | `eyebrow`, `title`, `subtitle`, `author` | one title, one supporting line |
| `agenda` | `title`, `items` | up to 8 items |
| `bullets` | `title`, `bullets` | up to 8 bullets |
| `two-column` | `title`, `columns` | exactly 2 columns |
| `metrics` | `title`, `metrics` | 2 to 4 metrics |
| `timeline` | `title`, `items` | 3 to 6 milestones |
| `table` | `title`, `headers`, `rows` | 2 to 5 columns, up to 8 rows |
| `quote` | `eyebrow`, `quote`, `attribution` | one pull quote |
| `statement` | `title`, `body` | one claim, one support line |
| `closing` | `title`, `body`, `author`, `note` | one next step |

Every entry in `items`, `bullets`, `columns`, `metrics`, `headers`, and `rows` must be non-empty, and table rows must match the header count. Invalid input throws with the slide, field, and expected count instead of producing a broken slide.

## Why nothing overflows

The fitter uses the linter's own line estimate: the same character widths, point-to-pixel factor, and 1.08 line spacing. It lowers the font size in 2 pt steps until the measured height fits, never below 24 pt for body copy or 44 pt for titles. If copy still cannot fit, `proDeck()` runs `checkDeck()` and throws the exact finding and fix. Panels are marked as background geometry, and all foreground boxes are laid out in disjoint rows or columns, so the overlap check stays clean.

`soft` glass is an editable translucent panel with a hairline border. `blur` adds a real `glass` spec: the browser renders backdrop blur and a specular edge, while PowerPoint writes the same clean translucent panel with a white outline. Neither setting emits video, so text appears exactly once and stays editable.
