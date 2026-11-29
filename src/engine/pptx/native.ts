import fs from 'node:fs/promises'
import path from 'node:path'
import PptxGenJS from 'pptxgenjs'
import JSZip from 'jszip'
import { CANVAS } from '../../contract/types.js'
import type { DeckDefinition, ElementDefinition, ImageElement, ShapeKind, SlideDefinition, TextElement } from '../../contract/types.js'
import type { SlideTransition } from '../../contract/motion.js'
import { asHex } from '../../linter/colors.js'
import { DEFAULT_CAMERA, cameraChanged, projectBox, settledCamera } from '../camera.js'
import type { CameraState } from '../camera.js'
import { slideTiming } from '../pptx-animation.js'

type PptxSlide = {
  addText(text: string, options: Record<string, unknown>): unknown
  addShape(shape: string, options: Record<string, unknown>): unknown
  addImage(options: Record<string, unknown>): unknown
  addMedia(options: Record<string, unknown>): unknown
  addNotes(notes: string | string[]): unknown
  background: { color: string }
}
type PptxPresentation = {
  ShapeType: Record<string, string>
  layout: string
  author: string
  company: string
  subject: string
  title: string
  lang: string
  theme: Record<string, string>
  defineLayout(layout: { name: string; width: number; height: number }): void
  addSlide(): PptxSlide
  writeFile(props: { fileName: string }): Promise<string>
}
const PptxConstructor = PptxGenJS as unknown as new () => PptxPresentation

const PX_PER_INCH = CANVAS.ppi
const SLIDE_WIDTH = CANVAS.width / PX_PER_INCH
const SLIDE_HEIGHT = CANVAS.height / PX_PER_INCH
const MC_NAMESPACE = 'http://schemas.openxmlformats.org/markup-compatibility/2006'
const P159_NAMESPACE = 'http://schemas.microsoft.com/office/powerpoint/2015/09/main'
const P14_NAMESPACE = 'http://schemas.microsoft.com/office/powerpoint/2010/main'

/** PowerPoint Morph lives in p159; p15 was an earlier, non-Morph extension. */
export const PPTX_MORPH_TRANSITION = '<p159:morph option="byObject"/>'

export interface PptxBuildOptions {
  directory?: string
  output: string
  mode?: 'native' | 'hybrid' | 'auto'
}

export interface PptxMediaAsset {
  path: string
  cover: string
  objectName: string
}

export interface PptxCoreOptions extends PptxBuildOptions {
  /** Called per slide in hybrid mode; a returned asset becomes the background. */
  videoForSlide?: (index: number) => Promise<PptxMediaAsset | undefined>
  /** Slides whose video is authoritative: only invisible text overlays are added. */
  videoSlides?: Set<number>
}

export interface PptxResult {
  output: string
  bytes: number
}

function safeName(value: string): string {
  return value.replace(/[\u0000-\u001f]/g, '').slice(0, 245)
}

export function elementName(element: ElementDefinition, index: number): string {
  return safeName(element.morphId ? `!!${element.morphId}` : element.id ?? `element-${index + 1}`)
}

function weightIsBold(weight: TextElement['fontWeight']): boolean {
  if (typeof weight === 'number') return weight >= 600
  return weight === 'semibold' || weight === 'bold'
}

function opacityTransparency(opacity: number | undefined): number {
  if (opacity === undefined) return 0
  return Math.max(0, Math.min(100, Math.round((1 - opacity) * 100)))
}

function shapeType(pptx: PptxPresentation, shape: ShapeKind | undefined): string {
  const value = shape ?? 'rect'
  const names: Record<ShapeKind, string> = {
    rect: 'rect',
    roundRect: 'roundRect',
    ellipse: 'ellipse',
    line: 'line',
    triangle: 'triangle',
    chevron: 'chevron',
    hexagon: 'hexagon',
  }
  const registry = (pptx as unknown as { ShapeType?: Record<string, string> }).ShapeType
  return registry?.[names[value]] ?? names[value]
}

/** Native geometry is the settled camera projection, so every object stays editable. */
function projectElement<T extends ElementDefinition>(element: T, camera: CameraState): T {
  if (!cameraChanged(camera, DEFAULT_CAMERA)) return element
  const box = projectBox(element, camera)
  return {
    ...element,
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
    rotate: (element.rotate ?? 0) + camera.rotate,
  }
}

export function addText(slide: PptxSlide, element: TextElement, deck: DeckDefinition, hidden = false): void {
  const options: Record<string, unknown> = {
    x: element.x / PX_PER_INCH,
    y: element.y / PX_PER_INCH,
    w: element.width / PX_PER_INCH,
    h: element.height / PX_PER_INCH,
    fontFace: element.fontFace ?? 'Aptos',
    fontSize: element.fontSize ?? 24,
    color: asHex(element.color, deck.theme, 'ink'),
    bold: weightIsBold(element.fontWeight),
    italic: element.italic ?? false,
    align: element.align ?? 'left',
    valign: element.valign === 'middle' || !element.valign ? 'mid' : element.valign,
    margin: 0,
    breakLine: false,
    fit: element.fit === 'none' ? 'none' : 'shrink',
    paraSpaceAfterPt: 0,
    charSpacing: element.letterSpacing ?? 0,
    transparency: hidden ? 100 : opacityTransparency(element.opacity),
  }
  if (element.rotate) options.rotate = element.rotate
  if (element.lineSpacing) options.lineSpacingMultiple = element.lineSpacing
  slide.addText(element.text, options as never)
}

export function addShape(slide: PptxSlide, element: Extract<ElementDefinition, { type: 'box' | 'shape' }>, deck: DeckDefinition, pptx: PptxPresentation): void {
  const fillColor = element.fill ? asHex(element.fill, deck.theme, 'secondary') : 'FFFFFF'
  const lineColor = element.stroke ? asHex(element.stroke, deck.theme, 'ink') : fillColor
  const glass = element.glass
  const options: Record<string, unknown> = {
    x: element.x / PX_PER_INCH,
    y: element.y / PX_PER_INCH,
    w: element.width / PX_PER_INCH,
    h: element.height / PX_PER_INCH,
    rotate: element.rotate ?? 0,
    fill: {
      color: fillColor,
      transparency: glass
        ? Math.round((1 - Math.min(1, Math.max(0, glass.opacity ?? 0.36))) * 100)
        : element.fill ? opacityTransparency(element.opacity) : 100,
    },
    line: glass
      ? { color: 'FFFFFF', width: glass.border ?? 1, transparency: 35 }
      : element.stroke
        ? { color: lineColor, width: element.lineWidth ?? 1, transparency: opacityTransparency(element.opacity) }
        : { color: lineColor, transparency: 100 },
    radius: element.radius,
  }
  slide.addShape(shapeType(pptx, element.shape), options as never)
}

export async function addImage(slide: PptxSlide, element: ImageElement, directory: string): Promise<void> {
  const imagePath = path.resolve(directory, element.src)
  await fs.access(imagePath)
  slide.addImage({
    path: imagePath,
    x: element.x / PX_PER_INCH,
    y: element.y / PX_PER_INCH,
    w: element.width / PX_PER_INCH,
    h: element.height / PX_PER_INCH,
    sizingCrop: element.fit !== 'contain',
    altText: element.alt,
    transparency: opacityTransparency(element.opacity),
    rotate: element.rotate ?? 0,
  } as never)
}

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}

const PPTX_DIRECTIONS: Record<string, string> = { left: 'l', right: 'r', up: 'u', down: 'd' }

/** Browser presets that have no exact OOXML peer use the closest native transition. */
export const PPTX_TRANSITION_MAP: Record<SlideTransition, string> = {
  none: '',
  cut: '',
  fade: '<p:fade/>',
  morph: PPTX_MORPH_TRANSITION,
  push: '<p:push dir="{dir}"/>',
  slide: '<p:cover dir="{dir}"/>',
  wipe: '<p:wipe dir="{dir}"/>',
  reveal: '<p:reveal dir="{dir}"/>',
  cover: '<p:cover dir="{dir}"/>',
  zoom: PPTX_MORPH_TRANSITION,
  flip: '<p:fade/>',
  rise: '<p:push dir="u"/>',
  depth: '<p:fade/>',
  curtain: '<p:split dir="horz" orient="out"/>',
  dissolve: '<p:dissolve/>',
  glitch: '<p:randomBar dir="horz"/>',
}

function transitionAttributes(slide: SlideDefinition, speed = 'med'): string {
  const advTm = typeof slide.duration === 'number' ? ` advTm="${Math.max(300, Math.round(slide.duration))}"` : ''
  return `spd="${speed}" advClick="1"${advTm}`
}

/**
 * Morph is an Office 2015 extension. Wrap it in mc:AlternateContent so older
 * readers take the fade fallback instead of discarding the transition entirely.
 * The transition belongs to the slide being entered.
 */
function morphTransitionMarkup(slide: SlideDefinition): string {
  const attributes = transitionAttributes(slide, 'slow')
  const duration = typeof slide.duration === 'number' ? ` p14:dur="${Math.max(300, Math.round(slide.duration))}"` : ''
  return `<mc:AlternateContent xmlns:mc="${MC_NAMESPACE}">`
    + `<mc:Choice xmlns:p159="${P159_NAMESPACE}" xmlns:p14="${P14_NAMESPACE}" Requires="p159">`
    + `<p:transition ${attributes}${duration}>${PPTX_MORPH_TRANSITION}</p:transition>`
    + `</mc:Choice><mc:Fallback><p:transition ${attributes}><p:fade/></p:transition></mc:Fallback>`
    + '</mc:AlternateContent>'
}

function transitionMarkup(slide: SlideDefinition): string {
  const name = slide.transition
  if (!name || !Object.prototype.hasOwnProperty.call(PPTX_TRANSITION_MAP, name)) return ''
  const template = PPTX_TRANSITION_MAP[name as SlideTransition]
  if (template === PPTX_MORPH_TRANSITION) return morphTransitionMarkup(slide)
  const direction = PPTX_DIRECTIONS[slide.slideMotion?.direction ?? 'right'] ?? 'r'
  const attributes = transitionAttributes(slide)
  if (!template) {
    const advTm = typeof slide.duration === 'number' ? ` advTm="${Math.max(300, Math.round(slide.duration))}"` : ''
    return `<p:transition advClick="1"${advTm}/>`
  }
  return `<p:transition ${attributes}>${template.replace('{dir}', direction)}</p:transition>`
}

/** Autoplay media call. The video asset is authored to begin and end on the same frame. */
function videoTimingMarkup(spid: number): string {
  return '<p:timing><p:tnLst><p:par>'
    + '<p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
    + '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
    + '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
    + '<p:par><p:cTn id="4" presetID="2" presetClass="mediacall" presetSubtype="0" fill="hold"'
    + ' nodeType="withEffect" repeatCount="indefinite"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
    + '<p:cmd type="call" cmd="play"><p:cBhvr><p:cTn id="5" dur="one" fill="hold"/>'
    + `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr></p:cmd>`
    + '</p:childTnLst></p:cTn></p:par>'
    + '</p:childTnLst></p:cTn></p:par>'
    + '</p:childTnLst></p:cTn></p:seq>'
    + '</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>'
}

/** Kinetic text falls back to native word/character builds when no motion is authored. */
function kineticTimingDeck(deck: DeckDefinition): DeckDefinition {
  return {
    ...deck,
    slides: deck.slides.map((slide) => ({
      ...slide,
      elements: slide.elements.map((element) => {
        if (element.type !== 'text' || !element.kinetic || element.motion) return element
        const mode = element.kinetic.mode ?? 'word'
        return {
          ...element,
          motion: {
            entrance: {
              effect: mode === 'char' ? 'chars' : mode === 'line' ? 'fade' : 'words',
              delay: element.kinetic.delay ?? 0,
              duration: element.kinetic.duration ?? 620,
              stagger: element.kinetic.stagger ?? (mode === 'line' ? 160 : 90),
              easing: 'out-expo',
            },
          },
        }
      }),
    })),
  }
}

function patchTiming(
  xml: string,
  slide: SlideDefinition,
  shapeIds: Map<number, number>,
  deck: DeckDefinition,
  videoSpid?: number,
  timingSlide?: SlideDefinition,
): string {
  let output = xml.replace(/<p:timing\b[\s\S]*?<\/p:timing>/i, '')
  const transition = transitionMarkup(slide)
  const timing = videoSpid !== undefined
    ? videoTimingMarkup(videoSpid)
    : slideTiming(timingSlide ?? slide, shapeIds, deck)
  const markup = `${transition}${timing}`
  if (!markup) return output
  if (/<\/p:clrMapOvr>/i.test(output)) return output.replace(/<\/p:clrMapOvr>/i, (match) => `${match}${markup}`)
  return output.replace(/<\/p:sld>/i, `${markup}</p:sld>`)
}

export interface OrderedElement {
  element: ElementDefinition
  index: number
}

/** Decorative shapes are written first so foreground text is never covered. */
export function renderOrder(slide: SlideDefinition): OrderedElement[] {
  return slide.elements
    .map((element, index) => ({ element, index }))
    .sort((a, b) => Number(Boolean(b.element.background)) - Number(Boolean(a.element.background)))
}

function patchShapeNames(xml: string, order: OrderedElement[]): { xml: string; shapeIds: Map<number, number> } {
  const shapeIds = new Map<number, number>()
  let shapeIndex = 0
  // pptxgenjs reuses an id when a media shape precedes the first text shape,
  // so renumber every non-group shape from one sequence. Timing spids are
  // rebuilt from this map below, so they always point at the intended shape.
  let nextId = 2
  const output = xml.replace(/<p:cNvPr\b[^>]*>/g, (tag) => {
    const id = Number(/\bid="(\d+)"/.exec(tag)?.[1] ?? 0)
    if (id === 1) return tag
    const ordered = order[shapeIndex]
    if (!ordered) return tag
    const assigned = nextId
    nextId += 1
    shapeIds.set(ordered.index, assigned)
    const name = escapeXml(elementName(ordered.element, ordered.index))
    shapeIndex += 1
    let patched = /\bid="\d+"/.test(tag) ? tag.replace(/\bid="\d+"/, `id="${assigned}"`) : `${tag.slice(0, -1)} id="${assigned}">`
    if (/\bname="[^"]*"/.test(patched)) patched = patched.replace(/\bname="[^"]*"/, `name="${name}"`)
    else patched = patched.replace(/>$/, ` name="${name}">`)
    return patched
  })
  return { xml: output, shapeIds }
}

export function createPresentation(deck: DeckDefinition): PptxPresentation {
  const pptx = new PptxConstructor()
  pptx.defineLayout({ name: 'VESP_WIDE', width: SLIDE_WIDTH, height: SLIDE_HEIGHT })
  pptx.layout = 'VESP_WIDE'
  pptx.author = deck.author ?? 'Veyra Labs'
  pptx.company = 'Veyra Labs'
  pptx.subject = 'Deterministic 16:9 presentation'
  pptx.title = deck.title
  pptx.lang = 'en-US'
  pptx.theme = { headFontFace: 'Aptos Display', bodyFontFace: 'Aptos', lang: 'en-US' }
  return pptx
}

/** Shared native writer. Hybrid mode uses the same naming and OOXML patch path. */
export async function buildPptxCore(deck: DeckDefinition, options: PptxCoreOptions): Promise<PptxResult> {
  const directory = options.directory ?? process.cwd()
  const output = path.resolve(options.output)
  const videoSlides = options.videoSlides ?? new Set<number>()
  const pptx = createPresentation(deck)
  const orders: OrderedElement[][] = []

  for (let slideIndex = 0; slideIndex < deck.slides.length; slideIndex += 1) {
    const slideDefinition = deck.slides[slideIndex]!
    const slide = pptx.addSlide()
    const background = slideDefinition.backgroundColor ?? 'dominant'
    slide.background = { color: asHex(background, deck.theme, 'dominant') }
    const video = videoSlides.has(slideIndex) ? await options.videoForSlide?.(slideIndex) : undefined
    const order: OrderedElement[] = []

    if (video) {
      slide.addMedia({
        type: 'video',
        path: video.path,
        cover: video.cover,
        objectName: video.objectName,
        x: 0,
        y: 0,
        w: SLIDE_WIDTH,
        h: SLIDE_HEIGHT,
      } as never)
      order.push({
        element: { type: 'box', id: video.objectName, x: 0, y: 0, width: CANVAS.width, height: CANVAS.height, background: true },
        index: -1,
      })
      // Video carries the pixels; text objects stay editable but hidden in playback.
      slideDefinition.elements.forEach((element, index) => {
        if (element.type === 'text') {
          addText(slide, element, deck, true)
          order.push({ element, index })
        }
      })
    } else {
      const camera = settledCamera(deck, slideIndex)
      for (const { element, index } of renderOrder(slideDefinition)) {
        const projected = projectElement(element, camera)
        if (projected.type === 'text') addText(slide, projected, deck)
        else if (projected.type === 'image') await addImage(slide, projected, directory)
        else if (projected.type === 'box' || projected.type === 'shape') addShape(slide, projected, deck, pptx)
        order.push({ element, index })
      }
    }
    if (slideDefinition.notes) slide.addNotes(slideDefinition.notes)
    orders.push(order)
  }

  await fs.mkdir(path.dirname(output), { recursive: true })
  const temporary = `${output}.tmp-${process.pid}.pptx`
  try {
    await pptx.writeFile({ fileName: temporary })
    const generated = await fs.readFile(temporary)
    const zip = await JSZip.loadAsync(generated)
    const timingDeck = kineticTimingDeck(deck)
    for (let slideIndex = 0; slideIndex < deck.slides.length; slideIndex += 1) {
      const file = zip.file(`ppt/slides/slide${slideIndex + 1}.xml`)
      if (!file) throw new Error(`PPTX package is missing slide${slideIndex + 1}.xml.`)
      let xml = await file.async('string')
      const patched = patchShapeNames(xml, orders[slideIndex] ?? [])
      xml = patched.xml
      const videoIndex = videoSlides.has(slideIndex) ? patched.shapeIds.get(-1) : undefined
      xml = patchTiming(
        xml,
        deck.slides[slideIndex]!,
        patched.shapeIds,
        timingDeck,
        videoIndex,
        timingDeck.slides[slideIndex],
      )
      zip.file(`ppt/slides/slide${slideIndex + 1}.xml`, xml)
    }
    const patched = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } })
    await fs.writeFile(output, patched)
  } finally {
    await fs.rm(temporary, { force: true })
  }
  const stats = await fs.stat(output)
  return { output, bytes: stats.size }
}

export async function buildNativePptx(deck: DeckDefinition, options: PptxBuildOptions): Promise<PptxResult> {
  return buildPptxCore(deck, options)
}
