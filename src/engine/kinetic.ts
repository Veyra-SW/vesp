/**
 * Deterministic spring typography. Token timing and curve sampling are pure
 * functions of the slide clock; the browser evaluates the same closed-form
 * second-order step response from the contract-owned spring constants.
 */
import { SPRING_PRESETS } from '../contract/motion.js'
import type { KineticMode, KineticSpec, SpringPreset } from '../contract/motion.js'

export interface ResolvedKinetic {
  mode: KineticMode
  spring: SpringPreset
  preset: { damping: number; frequency: number }
  delay: number
  duration: number
  stagger: number
  distance: number
}

export interface KineticToken {
  index: number
  line: number
  text: string
  /** Character offsets into the authored text, used to keep whitespace intact. */
  start: number
  end: number
  delay: number
  duration: number
}

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value))

/** Resolve optional author values to the deterministic defaults. */
export function resolveKinetic(spec?: KineticSpec | null): ResolvedKinetic {
  const mode: KineticMode = spec?.mode ?? 'word'
  const spring: SpringPreset = spec?.spring && Object.prototype.hasOwnProperty.call(SPRING_PRESETS, spec.spring)
    ? spec.spring
    : 'snappy'
  const number = (value: number | undefined, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback
  return {
    mode,
    spring,
    preset: SPRING_PRESETS[spring],
    delay: number(spec?.delay, 0),
    duration: Math.max(1, number(spec?.duration, 620)),
    stagger: number(spec?.stagger, mode === 'line' ? 160 : 90),
    distance: number(spec?.distance, 36),
  }
}

interface LocatedToken {
  line: number
  text: string
  start: number
  end: number
}

/** Locate visual tokens in authored text without changing any whitespace. */
export function tokenizeKinetic(text: string, mode: KineticMode): LocatedToken[] {
  const tokens: LocatedToken[] = []
  const lines = text.split(/\r?\n/)
  let offset = 0
  lines.forEach((line, lineIndex) => {
    if (mode === 'line') {
      if (line.length > 0) tokens.push({ line: lineIndex, text: line, start: offset, end: offset + line.length })
    } else if (mode === 'char') {
      let cursor = 0
      for (const character of line) {
        if (!/\s/u.test(character)) {
          tokens.push({ line: lineIndex, text: character, start: offset + cursor, end: offset + cursor + character.length })
        }
        cursor += character.length
      }
    } else {
      for (const match of line.matchAll(/\S+/g)) {
        tokens.push({
          line: lineIndex,
          text: match[0]!,
          start: offset + (match.index ?? 0),
          end: offset + (match.index ?? 0) + match[0]!.length,
        })
      }
    }
    offset += line.length + 1
  })
  return tokens
}

/** One row per token with its deterministic start and settle time. */
export function tokenTimings(text: string, spec?: KineticSpec | null): KineticToken[] {
  const resolved = resolveKinetic(spec)
  return tokenizeKinetic(text, resolved.mode).map((token, index) => ({
    ...token,
    index,
    delay: resolved.delay + index * resolved.stagger,
    duration: resolved.duration,
  }))
}

/** Total milliseconds until the final token settles. */
export function kineticBudget(text: string, spec?: KineticSpec | null): number {
  const tokens = tokenTimings(text, spec)
  if (tokens.length === 0) return resolveKinetic(spec).delay
  const last = tokens[tokens.length - 1]!
  return last.delay + last.duration
}

/**
 * Step response of an underdamped second-order system. Progress below one can
 * overshoot (the spring), and the value is exactly one at the end so seeked
 * frames settle identically in every renderer.
 */
export function springStep(preset: { damping: number; frequency: number }, progress: number): number {
  const p = clamp01(progress)
  if (p <= 0) return 0
  if (p >= 1) return 1
  const zeta = Math.min(0.98, Math.max(0.01, preset.damping))
  const omega = Math.max(0.1, preset.frequency)
  const damped = omega * Math.sqrt(1 - zeta * zeta)
  return 1 - Math.exp(-zeta * omega * p) * (Math.cos(damped * p) + ((zeta * omega) / damped) * Math.sin(damped * p))
}

/** Sample one token at an absolute slide clock, in milliseconds. */
export function springValue(token: KineticToken, elapsed: number, resolved: ResolvedKinetic): number {
  return springStep(resolved.preset, (elapsed - token.delay) / token.duration)
}
