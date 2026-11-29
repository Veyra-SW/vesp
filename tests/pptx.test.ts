import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import JSZip from 'jszip'
import type { DeckDefinition } from '../src/contract/types.js'
import { loadDeck } from '../src/contract/loader.js'
import { buildPptx } from '../src/engine/pptx.js'

interface ParsedTag {
  tag: string
  attrs: Record<string, string>
  parent?: ParsedTag
  children: ParsedTag[]
  selfClosing: boolean
}

/** Minimal parser for the generated PresentationML timing tree. */
function parseTags(xml: string): ParsedTag[] {
  const tags: ParsedTag[] = []
  const stack: ParsedTag[] = []
  const tagPattern = /<(\/?)(p:[A-Za-z][\w.-]*)\b([^>]*)>/g
  let match: RegExpExecArray | null
  while ((match = tagPattern.exec(xml)) !== null) {
    const closing = match[1] === '/'
    const tag = match[2]!
    if (closing) {
      stack.pop()
      continue
    }
    const attrs: Record<string, string> = {}
    const attrPattern = /([\w:-]+)\s*=\s*"([^"]*)"/g
    let attr: RegExpExecArray | null
    while ((attr = attrPattern.exec(match[3] ?? '')) !== null) attrs[attr[1]!] = attr[2]!
    const selfClosing = /\/\s*>$/.test(match[0])
    const parsed: ParsedTag = { tag, attrs, parent: stack.at(-1), children: [], selfClosing }
    if (parsed.parent) parsed.parent.children.push(parsed)
    tags.push(parsed)
    if (!selfClosing) stack.push(parsed)
  }
  return tags
}

function child(tag: ParsedTag | undefined, name: string): ParsedTag | undefined {
  return tag?.children.find((item) => item.tag === name)
}

function expectedElementName(element: { morphId?: string; id?: string }, index: number): string {
  return (element.morphId ? `!!${element.morphId}` : element.id ?? `element-${index + 1}`)
    .replace(/[\u0000-\u001f]/g, '')
    .slice(0, 245)
}

function expectedShapeOrder(slide: DeckDefinition['slides'][number]): string[] {
  return slide.elements
    .map((element, index) => ({ element, index }))
    .sort((a, b) => Number(Boolean(b.element.background)) - Number(Boolean(a.element.background)))
    .map(({ element, index }) => expectedElementName(element, index))
}

function shapeNames(xml: string): string[] {
  const tree = /<p:spTree>([\s\S]*?)<\/p:spTree>/.exec(xml)?.[1] ?? ''
  return Array.from(tree.matchAll(/<p:cNvPr\b([^>]*)>/g)).flatMap((match) => {
    const attrs = match[1] ?? ''
    if (/\bid="1"/.test(attrs)) return []
    const name = /name="([^"]*)"/.exec(attrs)?.[1]
    return name === undefined ? [] : [name]
  })
}

test('PPTX contains native Morph transitions and shared PowerPoint object names', async () => {
  const { deck, directory } = await loadDeck(path.resolve('examples/flagship/deck.tsx'))
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'vesp-pptx-test-'))
  const output = path.join(scratch, 'flagship.pptx')
  try {
    const result = await buildPptx(deck, { directory, output })
    assert.ok(result.bytes > 10_000)
    const archive = await JSZip.loadAsync(await fs.readFile(output))
    assert.ok(archive.file('[Content_Types].xml'))
    const slide1 = await archive.file('ppt/slides/slide1.xml')!.async('string')
    const slide2 = await archive.file('ppt/slides/slide2.xml')!.async('string')
    const slide3 = await archive.file('ppt/slides/slide3.xml')!.async('string')
    const slide4 = await archive.file('ppt/slides/slide4.xml')!.async('string')
    const slide6 = await archive.file('ppt/slides/slide6.xml')!.async('string')
    assert.match(slide2, /p159:morph option="byObject"/)
    assert.match(slide2, /mc:AlternateContent/)
    assert.match(slide2, /Requires="p159"/)
    assert.match(slide2, /<mc:Fallback>[\s\S]*?<p:fade\/>/)
    assert.match(slide2, /p14:dur="1500"/)
    assert.match(slide2, /name="!!hero-card"/)
    assert.match(slide3, /name="!!hero-card"/)
    assert.match(slide6, /name="!!timeline-rail"/)
    assert.match(slide1, /<p:timing>/)
    assert.match(slide1, /<p:animEffect/)
    assert.match(slide4, /<p:wipe dir="r"/)
  } finally {
    await fs.rm(scratch, { recursive: true, force: true })
  }
})

test('PPTX writes native entrance, emphasis, exit, path, trigger, and paragraph animations', async () => {
  const { deck, directory } = await loadDeck(path.resolve('examples/masterpiece/deck.tsx'))
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'vesp-pptx-animation-test-'))
  const output = path.join(scratch, 'masterpiece.pptx')
  try {
    await buildPptx(deck, { directory, output })
    const archive = await JSZip.loadAsync(await fs.readFile(output))
    const slideXml = await Promise.all(
      deck.slides.map((_, index) => archive.file(`ppt/slides/slide${index + 1}.xml`)!.async('string')),
    )
    const all = slideXml.join('')

    // PowerPoint Animation Pane metadata on every effect row.
    assert.match(all, /presetID="\d+"/)
    assert.match(all, /presetClass="entr"/)
    assert.match(all, /presetClass="emph"/)
    assert.match(all, /presetClass="exit"/)
    assert.match(all, /presetClass="path"/)
    assert.match(all, /grpId="\d+"/)
    assert.match(all, /nodeType="clickEffect"/)
    assert.match(all, /nodeType="withEffect"/)
    assert.match(all, /nodeType="afterEffect"/)
    assert.match(all, /accel="\d+" decel="\d+"/)

    // Native behaviors: visibility, fly-in/out, emphasis transforms.
    assert.match(all, /style\.visibility/)
    assert.match(all, /<p:animMotion/)
    assert.match(all, /<p:animRot by="-?\d+"/)
    assert.match(all, /<p:animScale/)
    assert.doesNotMatch(all, /<p:by\b/)

    // Relative motion paths keep the shape at its authored position.
    assert.match(all, /<p:animMotion[^>]*path="m -?[\d.]+ -?[\d.]+/)
    assert.doesNotMatch(all, /path="[ML]/)

    // Text builds and word/letter iteration.
    assert.match(all, /<p:bldP spid="\d+" grpId="\d+"/)
    assert.match(all, /<p:iterate type="(wd|lt)"/)

    // Trigger-driven interactive sequences.
    assert.match(slideXml[9]!, /nodeType="interactiveSeq"/)
    assert.match(slideXml[9]!, /evt="onClick"/)

    for (const xml of slideXml) {
      assert.ok(xml.includes('<p:timing>'), 'every slide has a native timing tree')
    }
  } finally {
    await fs.rm(scratch, { recursive: true, force: true })
  }
})

test('PPTX timing is canonical PowerPoint XML, not merely annotated', async () => {
  const { deck, directory } = await loadDeck(path.resolve('examples/masterpiece/deck.tsx'))
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'vesp-pptx-canonical-test-'))
  const output = path.join(scratch, 'masterpiece.pptx')
  try {
    await buildPptx(deck, { directory, output })
    const archive = await JSZip.loadAsync(await fs.readFile(output))

    for (let slideIndex = 0; slideIndex < deck.slides.length; slideIndex += 1) {
      const xml = await archive.file(`ppt/slides/slide${slideIndex + 1}.xml`)!.async('string')
      const tags = parseTags(xml)
      const timingNodes = tags.filter((tag) => tag.tag === 'p:cTn')

      // PowerPoint numbers all time nodes in document order from one.
      const ids = timingNodes.map((tag) => Number(tag.attrs.id))
      assert.ok(ids.every(Number.isFinite), `slide${slideIndex + 1} has an unnamed time node`)
      assert.deepEqual(ids, ids.map((_, index) => index + 1), `slide${slideIndex + 1} timing ids`)

      for (const effect of timingNodes.filter((tag) => tag.attrs.presetID)) {
        const effectPar = effect.parent
        assert.equal(effectPar?.tag, 'p:par', `slide${slideIndex + 1} effect parent`)
        const effectList = effectPar?.parent
        assert.equal(effectList?.tag, 'p:childTnLst', `slide${slideIndex + 1} effect list`)
        const wrapper = effectList?.parent
        assert.equal(wrapper?.tag, 'p:cTn', `slide${slideIndex + 1} effect wrapper`)
        assert.equal(wrapper?.attrs.presetID, undefined, `slide${slideIndex + 1} nested effect`)
        assert.equal(wrapper?.attrs.nodeType, undefined, `slide${slideIndex + 1} wrapper nodeType`)
        assert.equal(wrapper?.children.filter((item) => item.tag === 'p:childTnLst').length, 1)
        assert.equal(child(wrapper, 'p:childTnLst'), effectList)

        // No extra delay wrapper may sit between the click group and the effect.
        const wrapperPar = wrapper?.parent
        assert.equal(wrapperPar?.tag, 'p:par', `slide${slideIndex + 1} wrapper parent`)
        const sequenceList = wrapperPar?.parent
        assert.equal(sequenceList?.tag, 'p:childTnLst', `slide${slideIndex + 1} sequence list`)
        const sequence = sequenceList?.parent
        assert.ok(
          sequence?.tag === 'p:cTn' && (sequence.attrs.nodeType === 'mainSeq' || sequence.attrs.nodeType === 'interactiveSeq'),
          `slide${slideIndex + 1} sequence anchor`,
        )
      }

      // Visibility nodes are self-closed; PowerPoint repairs the alternative.
      for (const set of tags.filter((tag) => tag.tag === 'p:set')) {
        const behavior = child(set, 'p:cBhvr')
        const visibility = child(behavior, 'p:cTn')
        assert.ok(visibility, `slide${slideIndex + 1} visibility node`)
        assert.ok(visibility.selfClosing, `slide${slideIndex + 1} visibility cTn is not self-closed`)
        assert.equal(child(visibility, 'p:stCondLst'), undefined)
      }

      // Plain shape targets are self-closed; paragraph targets keep p:txEl.
      for (const target of tags.filter((tag) => tag.tag === 'p:spTgt' && !child(tag, 'p:txEl'))) {
        assert.ok(target.selfClosing, `slide${slideIndex + 1} shape target is not self-closed`)
      }

      const shapeIds = new Set(
        Array.from(xml.matchAll(/<p:cNvPr\b[^>]*\bid="(\d+)"/g)).map((match) => Number(match[1])),
      )
      for (const target of tags.filter((tag) => tag.tag === 'p:spTgt')) {
        assert.ok(shapeIds.has(Number(target.attrs.spid)), `slide${slideIndex + 1} has an invalid spid`)
      }
    }

    // Decorative shapes precede foreground text so text is never covered.
    for (let slideIndex = 0; slideIndex < deck.slides.length; slideIndex += 1) {
      const xml = await archive.file(`ppt/slides/slide${slideIndex + 1}.xml`)!.async('string')
      assert.deepEqual(shapeNames(xml), expectedShapeOrder(deck.slides[slideIndex]!), `slide${slideIndex + 1} z-order`)
    }

    // Omitted start means automatic After Previous playback in PowerPoint.
    const firstSlide = parseTags(await archive.file('ppt/slides/slide1.xml')!.async('string'))
    assert.ok(firstSlide.some((tag) => tag.attrs.nodeType === 'afterEffect'), 'default builds are After Previous')
    assert.ok(!firstSlide.some((tag) => tag.attrs.nodeType === 'clickEffect'), 'no stray click effects')
  } finally {
    await fs.rm(scratch, { recursive: true, force: true })
  }
})
