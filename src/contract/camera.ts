/**
 * Author-facing virtual camera contract. A slide camera names a point in the
 * authored 1920 × 1080 world plus a zoom and rotation. Renderers turn it into
 * CSS or projected OpenXML geometry; the authored numbers never change.
 */

export interface CameraSpec {
  /** World x coordinate at the centre of the frame. Defaults to 960. */
  x?: number
  /** World y coordinate at the centre of the frame. Defaults to 540. */
  y?: number
  /** Zoom factor. Defaults to 1. */
  zoom?: number
  /** Rotation in degrees around the frame centre. Defaults to 0. */
  rotate?: number
}

export const DEFAULT_CAMERA_SPEC: Readonly<Required<CameraSpec>> = Object.freeze({
  x: 960,
  y: 540,
  zoom: 1,
  rotate: 0,
})

const RECORD = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}

function numberOrUndefined(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

/** Accepts partial camera specs; renderers apply the defaults when sampling. */
export function normalizeCameraSpec(value: unknown): CameraSpec | undefined {
  const raw = RECORD(value)
  const camera: CameraSpec = {}
  for (const key of ['x', 'y', 'zoom', 'rotate'] as const) {
    const number = numberOrUndefined(raw[key])
    if (number === undefined) continue
    if (key === 'zoom' && number <= 0) continue
    camera[key] = number
  }
  return Object.keys(camera).length > 0 ? camera : undefined
}
