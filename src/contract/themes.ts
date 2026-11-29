import type { PaletteToken, Theme, ThemeMode } from './types.js'

export const THEMES: Record<ThemeMode, Theme> = {
  obsidian: {
    mode: 'obsidian',
    palette: {
      dominant: 'oklch(16% 0.018 262)',
      secondary: 'oklch(23% 0.022 262)',
      accent: 'oklch(73% 0.145 72)',
      ink: 'oklch(96% 0.009 90)',
      muted: 'oklch(74% 0.018 255)',
      usage: { dominant: 60, secondary: 30, accent: 10 },
    },
  },
  'warm-paper': {
    mode: 'warm-paper',
    palette: {
      dominant: 'oklch(96% 0.018 88)',
      secondary: 'oklch(90% 0.024 84)',
      accent: 'oklch(57% 0.17 32)',
      ink: 'oklch(21% 0.022 60)',
      muted: 'oklch(47% 0.026 68)',
      usage: { dominant: 60, secondary: 30, accent: 10 },
    },
  },
  'studio-light': {
    mode: 'studio-light',
    palette: {
      dominant: 'oklch(98% 0.006 255)',
      secondary: 'oklch(92% 0.012 250)',
      accent: 'oklch(58% 0.16 28)',
      ink: 'oklch(19% 0.018 255)',
      muted: 'oklch(48% 0.018 255)',
      usage: { dominant: 60, secondary: 30, accent: 10 },
    },
  },
}

export function isPaletteToken(value: unknown): value is PaletteToken {
  return typeof value === 'string' && ['dominant', 'secondary', 'accent', 'ink', 'muted'].includes(value)
}

export function resolveColor(value: string | undefined, theme: Theme, fallback: PaletteToken): string {
  if (!value) return theme.palette[fallback]
  if (isPaletteToken(value)) return theme.palette[value]
  return value
}
