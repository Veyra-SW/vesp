import type { ColorRef, PaletteToken, Theme } from '../contract/types.js'

const OKLCH = /^oklch\(\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)%?)\s+([+-]?(?:\d+(?:\.\d*)?|\.\d+)%?)\s+([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:deg)?(?:\s*\/\s*[\d.]+%?)?\s*\)$/i

export interface OklchValue {
  l: number
  c: number
  h: number
}

export function parseOklch(value: string): OklchValue | undefined {
  const match = OKLCH.exec(value.trim())
  if (!match) return undefined
  const lText = match[1]!
  const cText = match[2]!
  const l = Number(lText.replace('%', '')) / (lText.endsWith('%') ? 100 : 1)
  const c = Number(cText.replace('%', '')) * (cText.endsWith('%') ? 0.004 : 1)
  const h = Number(match[3]!)
  if (!Number.isFinite(l) || !Number.isFinite(c) || !Number.isFinite(h) || l < 0 || l > 1 || c < 0) return undefined
  return { l, c, h: ((h % 360) + 360) % 360 }
}

function linearToSrgb(value: number): number {
  const clipped = Math.min(1, Math.max(0, value))
  return clipped <= 0.0031308 ? 12.92 * clipped : 1.055 * Math.pow(clipped, 1 / 2.4) - 0.055
}

function channelHex(value: number): string {
  return Math.round(Math.min(1, Math.max(0, value)) * 255).toString(16).padStart(2, '0').toUpperCase()
}

export function oklchToHex(value: string): string {
  const parsed = parseOklch(value)
  if (!parsed) throw new Error(`Invalid OKLCH color: ${value}`)
  const angle = (parsed.h * Math.PI) / 180
  const a = parsed.c * Math.cos(angle)
  const b = parsed.c * Math.sin(angle)
  const l_ = parsed.l + 0.3963377774 * a + 0.2158037573 * b
  const m_ = parsed.l - 0.1055613458 * a - 0.0638541728 * b
  const s_ = parsed.l - 0.0894841775 * a - 1.291485548 * b
  const l = l_ * l_ * l_
  const m = m_ * m_ * m_
  const s = s_ * s_ * s_
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
  const blue = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  return `#${channelHex(linearToSrgb(r))}${channelHex(linearToSrgb(g))}${channelHex(linearToSrgb(blue))}`
}

export function paletteValue(value: ColorRef | undefined, theme: Theme, fallback: PaletteToken): string {
  if (!value) return theme.palette[fallback]
  if (['dominant', 'secondary', 'accent', 'ink', 'muted'].includes(value)) return theme.palette[value as PaletteToken]
  return value
}

export function isPaletteColor(value: string, theme: Theme): boolean {
  if (['dominant', 'secondary', 'accent', 'ink', 'muted'].includes(value)) return true
  return Object.values(theme.palette)
    .filter((item): item is string => typeof item === 'string')
    .some((item) => item.trim().toLowerCase() === value.trim().toLowerCase())
}

export function asHex(value: ColorRef | undefined, theme: Theme, fallback: PaletteToken): string {
  const resolved = paletteValue(value, theme, fallback)
  if (resolved.toLowerCase() === 'transparent') return 'FFFFFF'
  if (resolved.startsWith('#')) return resolved.slice(1).toUpperCase()
  return oklchToHex(resolved).slice(1)
}
