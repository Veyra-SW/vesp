/**
 * Pure virtual camera maths. Every value is in the authored 1920 × 1080 canvas,
 * never in viewport pixels. A slide camera selects a world point to centre; the
 * browser applies the transform to a `.world` layer and the native PPTX writer
 * projects element boxes into settled, editable slide coordinates.
 */
import { DEFAULT_CAMERA_SPEC } from '../contract/camera.js'
import type { CameraSpec } from '../contract/camera.js'
import { CANVAS } from '../contract/types.js'

export interface CameraState {
  x: number
  y: number
  zoom: number
  rotate: number
}

export interface Point {
  x: number
  y: number
}

export interface ProjectedBox {
  x: number
  y: number
  width: number
  height: number
}

export const DEFAULT_CAMERA: Readonly<CameraState> = Object.freeze({
  x: DEFAULT_CAMERA_SPEC.x,
  y: DEFAULT_CAMERA_SPEC.y,
  zoom: DEFAULT_CAMERA_SPEC.zoom,
  rotate: DEFAULT_CAMERA_SPEC.rotate,
})

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/** Resolve a partial camera spec to a complete, renderable state. */
export function cameraState(value?: CameraSpec | CameraState | null): CameraState {
  const raw = value ?? {}
  const zoom = finite(raw.zoom, DEFAULT_CAMERA.zoom)
  return {
    x: finite(raw.x, DEFAULT_CAMERA.x),
    y: finite(raw.y, DEFAULT_CAMERA.y),
    zoom: zoom > 0 ? zoom : DEFAULT_CAMERA.zoom,
    rotate: finite(raw.rotate, DEFAULT_CAMERA.rotate),
  }
}

/** Linear pan/zoom with the shortest signed arc for rotation. */
export function interpolateCamera(from: CameraState, to: CameraState, progress: number): CameraState {
  const t = Math.max(0, Math.min(1, progress))
  if (t >= 1) return { ...to }
  let rotate = to.rotate - from.rotate
  rotate = ((rotate + 180) % 360 + 360) % 360 - 180
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    zoom: from.zoom + (to.zoom - from.zoom) * t,
    rotate: from.rotate + rotate * t,
  }
}

export function cameraChanged(from: CameraState, to: CameraState): boolean {
  return Math.abs(from.x - to.x) > 1e-6
    || Math.abs(from.y - to.y) > 1e-6
    || Math.abs(from.zoom - to.zoom) > 1e-6
    || Math.abs(from.rotate - to.rotate) > 1e-6
}

/**
 * CSS transform input for a world layer. Applied in order:
 * `translate(centerX, centerY) rotate(angle) scale(zoom) translate(-focusX, -focusY)`.
 */
export function cameraMatrix(camera: CameraState, viewport = CANVAS) {
  const state = cameraState(camera)
  return {
    centerX: viewport.width / 2,
    centerY: viewport.height / 2,
    focusX: state.x,
    focusY: state.y,
    scale: state.zoom,
    rotate: state.rotate,
  }
}

/** World point to canvas point: zoom, rotate around the frame, then centre. */
export function projectPoint(point: Point, camera: CameraState | CameraSpec | null | undefined, viewport = CANVAS): Point {
  const state = cameraState(camera)
  const angle = (state.rotate * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const dx = point.x - state.x
  const dy = point.y - state.y
  return {
    x: viewport.width / 2 + (dx * cos - dy * sin) * state.zoom,
    y: viewport.height / 2 + (dx * sin + dy * cos) * state.zoom,
  }
}

/** Axis-aligned canvas bounds of a rotated, zoomed authored box. */
export function projectBox(box: ProjectedBox, camera: CameraState | CameraSpec | null | undefined, viewport = CANVAS): ProjectedBox {
  const corners = [
    projectPoint({ x: box.x, y: box.y }, camera, viewport),
    projectPoint({ x: box.x + box.width, y: box.y }, camera, viewport),
    projectPoint({ x: box.x, y: box.y + box.height }, camera, viewport),
    projectPoint({ x: box.x + box.width, y: box.y + box.height }, camera, viewport),
  ]
  const x = Math.min(...corners.map((corner) => corner.x))
  const y = Math.min(...corners.map((corner) => corner.y))
  return {
    x,
    y,
    width: Math.max(...corners.map((corner) => corner.x)) - x,
    height: Math.max(...corners.map((corner) => corner.y)) - y,
  }
}

/** The camera framing left behind when a slide's timeline has settled. */
export function settledCamera(deck: { slides: Array<{ camera?: CameraSpec }> }, index: number): CameraState {
  return cameraState(deck.slides[index]?.camera)
}

/** Seek-safe camera state for one slide at one clock value. */
export function cameraForSlide(
  deck: { slides: Array<{ camera?: CameraSpec }> },
  index: number,
  progress: number,
  fromIndex = index,
): CameraState {
  const target = settledCamera(deck, index)
  if (fromIndex === index || progress >= 1) return target
  return interpolateCamera(settledCamera(deck, fromIndex), target, progress)
}
