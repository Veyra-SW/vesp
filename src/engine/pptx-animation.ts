/**
 * Native PowerPoint animation compiler.
 *
 * Vesp's contract owns the authoring vocabulary; this module translates it to
 * the OOXML timing tree that PowerPoint's Animation Pane reads. Rows carry the
 * same metadata PowerPoint writes itself: presetID/presetClass/presetSubtype,
 * grpId, nodeType, accel/decel, paragraph targets, and interactive sequences.
 *
 * The browser renderer remains the authority for cinematic playback; this
 * compiler makes the editable .pptx genuinely animated rather than a set of
 * static slides with a transition between them.
 */
import type { MotionEasing, MotionStart } from '../contract/motion.js'
import type { DeckDefinition, ElementDefinition, SlideDefinition, TextElement } from '../contract/types.js'

type PresetClass = 'entr' | 'exit' | 'emph' | 'path'
type Behavior = (ids: Ids) => string

interface EffectRow {
  spid: number
  presetId: number
  presetClass: PresetClass
  presetSubtype: number
  start: MotionStart
  delay: number
  duration: number
  behavior: Behavior
  easing?: MotionEasing
  repeat?: number | 'indefinite'
  autoReverse?: boolean
  iterate?: { type: 'wd' | 'lt'; interval: number }
  triggerSpid?: number
  paragraph?: number
  build?: boolean
}

interface TimingGroup {
  wrapperDelay: string
  grpId: number
  rows: EffectRow[]
}

const ACCEL_DECEL: Record<MotionEasing, [number, number]> = {
  linear: [0, 0],
  ease: [25000, 25000],
  'ease-in': [100000, 0],
  'ease-out': [0, 100000],
  'ease-in-out': [50000, 50000],
  'out-expo': [0, 85000],
  'out-quint': [0, 80000],
  'out-cubic': [0, 65000],
  'in-out-cubic': [40000, 40000],
  spring: [0, 60000],
  snap: [40000, 40000],
}

const FLY_SUBTYPE: Record<string, number> = { right: 1, left: 2, bottom: 4, top: 8 }

/** PowerPoint numbers time nodes in document order, starting at one. */
class Ids {
  private value = 0

  next(): number {
    this.value += 1
    return this.value
  }
}

/** Behaviors allocate their ids only when written, keeping the tree sequential. */
function concat(...behaviors: Array<Behavior | undefined>): Behavior {
  return (ids) => behaviors.filter((behavior): behavior is Behavior => Boolean(behavior)).map((behavior) => behavior(ids)).join('')
}

function target(spid: number, paragraph?: number): string {
  if (paragraph === undefined) return `<p:spTgt spid="${spid}"/>`
  return `<p:spTgt spid="${spid}"><p:txEl><p:pRg st="${paragraph}" end="${paragraph}"/></p:txEl></p:spTgt>`
}

function visibilitySet(spid: number, visible: boolean, paragraph?: number): Behavior {
  return (ids) => `<p:set><p:cBhvr><p:cTn id="${ids.next()}" dur="1" fill="hold"/>`
    + `<p:tgtEl>${target(spid, paragraph)}</p:tgtEl>`
    + '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'
    + `</p:cBhvr><p:to><p:strVal val="${visible ? 'visible' : 'hidden'}"/></p:to></p:set>`
}

function animEffect(spid: number, duration: number, filter: string, transition: 'in' | 'out', paragraph?: number): Behavior {
  return (ids) => `<p:animEffect transition="${transition}" filter="${filter}"><p:cBhvr>`
    + `<p:cTn id="${ids.next()}" dur="${duration}"/>`
    + `<p:tgtEl>${target(spid, paragraph)}</p:tgtEl></p:cBhvr></p:animEffect>`
}

function animMotion(spid: number, duration: number, path: string): Behavior {
  return (ids) => `<p:animMotion origin="layout" path="${path}" pathEditMode="relative" rAng="0"><p:cBhvr>`
    + `<p:cTn id="${ids.next()}" dur="${duration}" fill="hold"/>`
    + `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`
    + '<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst>'
    + '</p:cBhvr></p:animMotion>'
}

function animScale(spid: number, duration: number, percent: number, autoReverse: boolean): Behavior {
  return (ids) => `<p:animScale><p:cBhvr>`
    + `<p:cTn id="${ids.next()}" dur="${duration}"${autoReverse ? ' autoRev="1"' : ' fill="hold"'}/>`
    + `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr>`
    + `<p:from x="100000" y="100000"/><p:to x="${percent}" y="${percent}"/></p:animScale>`
}

function animRotation(spid: number, duration: number, degrees: number, autoReverse: boolean): Behavior {
  return (ids) => `<p:animRot by="${Math.round(degrees * 60000)}"><p:cBhvr>`
    + `<p:cTn id="${ids.next()}" dur="${duration}"${autoReverse ? ' autoRev="1"' : ' fill="hold"'}/>`
    + `<p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl>`
    + '<p:attrNameLst><p:attrName>r</p:attrName></p:attrNameLst>'
    + '</p:cBhvr></p:animRot>'
}

function entranceRow(
  effect: string,
  spid: number,
  duration: number,
  paragraph: number | undefined,
  stagger: number,
): Pick<EffectRow, 'presetId' | 'presetSubtype' | 'behavior' | 'iterate'> {
  const show = visibilitySet(spid, true, paragraph)
  const fade = () => animEffect(spid, duration, 'fade', 'in', paragraph)
  switch (effect) {
    case 'rise': case 'slide-up': case 'drift': case 'fall': case 'slide-down':
    case 'slide-left': case 'slide-right': {
      const from = effect === 'fall' || effect === 'slide-down' ? 'top'
        : effect === 'slide-left' ? 'left' : effect === 'slide-right' ? 'right' : 'bottom'
      return {
        presetId: 2, presetSubtype: FLY_SUBTYPE[from]!,
        behavior: concat(show, animEffect(spid, duration, `slide(from${from[0]!.toUpperCase()}${from.slice(1)})`, 'in', paragraph)),
      }
    }
    case 'wipe': case 'reveal': {
      const right = effect === 'reveal'
      return {
        presetId: 22, presetSubtype: right ? 2 : 1,
        behavior: concat(show, animEffect(spid, duration, right ? 'wipe(right)' : 'wipe(left)', 'in', paragraph)),
      }
    }
    case 'zoom': case 'pop': case 'scale': case 'flip': {
      const extra = effect === 'flip' ? animRotation(spid, duration, 360, false)
        : effect === 'pop' || effect === 'scale' ? animScale(spid, duration, 133333, false)
          : undefined
      return {
        presetId: 23, presetSubtype: 0,
        behavior: concat(show, animEffect(spid, duration, 'image', 'in', paragraph), extra),
      }
    }
    case 'blur': case 'fade': case 'words': case 'chars': case 'typewriter': {
      const interval = stagger > 0 && duration > 0 ? Math.max(1000, Math.min(90000, Math.round((stagger / duration) * 100000))) : undefined
      const iterate = effect === 'chars' ? { type: 'lt' as const, interval: interval ?? 30000 }
        : effect === 'words' || effect === 'typewriter' ? { type: 'wd' as const, interval: interval ?? 30000 }
          : undefined
      return { presetId: 10, presetSubtype: 0, behavior: concat(show, fade()), iterate }
    }
    default:
      return { presetId: 10, presetSubtype: 0, behavior: concat(show, fade()) }
  }
}

function exitRow(
  effect: string,
  spid: number,
  duration: number,
  direction: string | undefined,
): Pick<EffectRow, 'presetId' | 'presetSubtype' | 'behavior'> {
  const hide = visibilitySet(spid, false)
  const filter = (name: string) => animEffect(spid, duration, name, 'out')
  const outDirection = direction === 'up' ? 'top' : direction === 'down' ? 'bottom' : direction ?? 'bottom'
  switch (effect) {
    case 'fly-out': {
      const subtype = FLY_SUBTYPE[outDirection] ?? 4
      const to = outDirection[0]!.toUpperCase() + outDirection.slice(1)
      return { presetId: 2, presetSubtype: subtype, behavior: concat(filter(`slide(to${to})`), hide) }
    }
    case 'wipe':
      return { presetId: 22, presetSubtype: 1, behavior: concat(filter('wipe(left)'), hide) }
    case 'zoom':
      return { presetId: 23, presetSubtype: 0, behavior: concat(filter('image'), hide) }
    case 'disappear':
      return { presetId: 1, presetSubtype: 0, behavior: hide }
    default:
      return { presetId: 10, presetSubtype: 0, behavior: concat(filter('fade'), hide) }
  }
}

function emphasisRow(
  effect: string,
  spid: number,
  duration: number,
  repeat: number | 'indefinite' | undefined,
): Pick<EffectRow, 'presetId' | 'presetSubtype' | 'behavior' | 'repeat' | 'autoReverse'> {
  switch (effect) {
    case 'spin':
      return { presetId: 5, presetSubtype: 0, behavior: animRotation(spid, duration, 360, false), repeat }
    case 'teeter':
      return { presetId: 6, presetSubtype: 0, behavior: animRotation(spid, duration, 12, true), repeat, autoReverse: true }
    case 'grow':
      return { presetId: 6, presetSubtype: 0, behavior: animScale(spid, duration, 180000, true), repeat, autoReverse: true }
    case 'blink':
      return {
        presetId: 10, presetSubtype: 0,
        behavior: concat(animEffect(spid, duration, 'fade', 'out'), animEffect(spid, duration, 'fade', 'in')),
        repeat, autoReverse: true,
      }
    case 'pulse':
    default:
      return { presetId: 25, presetSubtype: 0, behavior: animScale(spid, duration, 133333, true), repeat, autoReverse: true }
  }
}

/**
 * Motion keyframes are offsets from the element's authored position, so the
 * PowerPoint path uses lowercase relative points. Absolute points would snap
 * the shape to the slide origin on playback.
 */
function normalizedPath(keyframes: Array<{ x?: number; y?: number }>): string {
  const points = keyframes.map((frame) => `${Number((frame.x ?? 0) / 1920).toFixed(5)} ${Number((frame.y ?? 0) / 1080).toFixed(5)}`)
  return `m ${points.join(' l ')} e`
}

function ambientRows(motion: NonNullable<ElementDefinition['motion']>, spid: number, duration: number): EffectRow[] {
  const ambient = motion.ambient
  if (!ambient || ambient.effect === 'none') return []
  const period = ambient.period ?? 3200
  const amplitude = ambient.amplitude ?? 24
  const repeat: number | 'indefinite' = 'indefinite'
  if (ambient.effect === 'spin' || ambient.effect === 'sway' || ambient.effect === 'breathe' || ambient.effect === 'pulse' || ambient.effect === 'shimmer') {
    const effect = ambient.effect === 'spin' ? 'spin'
      : ambient.effect === 'sway' ? 'teeter'
        : ambient.effect === 'shimmer' ? 'blink' : 'pulse'
    return [{
      spid, presetClass: 'emph', start: 'with-previous', delay: 0, duration: period,
      ...emphasisRow(effect, spid, period, repeat),
    }]
  }
  const path = ambient.effect === 'float'
    ? `m 0 0 l 0 ${Number((-amplitude / 1080).toFixed(5))} e`
    : `m 0 0 l ${Number((amplitude / 1920).toFixed(5))} ${Number((-amplitude / 1080).toFixed(5))} l ${Number((-amplitude / 1920).toFixed(5))} ${Number((-amplitude / 1080).toFixed(5))} l ${Number((-amplitude / 1920).toFixed(5))} 0 e`
  return [{
    spid, presetId: 42, presetClass: 'path', presetSubtype: 0, start: 'with-previous',
    delay: 0, duration: period, repeat, autoReverse: true,
    behavior: animMotion(spid, period, path),
  }]
}

function textParagraphs(element: TextElement): string[] {
  return element.text.split(/\r?\n/)
}

function rowsForSlide(slide: SlideDefinition, shapeIds: Map<number, number>): EffectRow[] {
  const rows: EffectRow[] = []
  const byId = new Map<string, number>()
  slide.elements.forEach((element, index) => {
    if (element.id) byId.set(element.id, index)
  })

  const hidden = new Set<string>()
  slide.elements.forEach((element, index) => {
    const spid = shapeIds.get(index)
    const motion = element.motion
    if (!spid || !motion) return
    const triggerIndex = (name: string | undefined): number | undefined => {
      if (!name) return undefined
      const candidate = byId.get(name)
      return candidate === undefined ? undefined : shapeIds.get(candidate)
    }
    // Browser playback is deterministic on slide entry, so editable PowerPoint
    // builds default to After Previous. An explicit trigger stays interactive.
    const startOf = (start: MotionStart | undefined, trigger: string | undefined): MotionStart => start ?? (trigger ? 'on-click' : 'after-previous')
    const triggerOf = (trigger: string | undefined): number | undefined => triggerIndex(trigger)

    const entrance = motion.entrance
    if (entrance && entrance.effect !== 'none') {
      const duration = Math.max(120, Math.round(entrance.duration ?? 620))
      const stagger = Math.max(0, Math.round(entrance.stagger ?? 0))
      const paragraphs = motion.byParagraph && element.type === 'text' ? textParagraphs(element) : ['']
      paragraphs.forEach((_, paragraphIndex) => {
        const paragraph = motion.byParagraph ? paragraphIndex : undefined
        const hideKey = `${spid}:${paragraph ?? 'all'}`
        if (!hidden.has(hideKey)) {
          hidden.add(hideKey)
          rows.push({
            spid,
            paragraph,
            presetId: 1,
            presetClass: 'entr',
            presetSubtype: 0,
            start: 'with-previous',
            delay: 0,
            duration: 1,
            behavior: visibilitySet(spid, false, paragraph),
          })
        }
        const mapped = entranceRow(entrance.effect, spid, duration, paragraph, stagger)
        rows.push({
          spid,
          paragraph,
          presetId: mapped.presetId,
          presetClass: 'entr',
          presetSubtype: mapped.presetSubtype,
          start: paragraphIndex === 0 ? startOf(entrance.start, entrance.trigger) : 'after-previous',
          delay: paragraphIndex === 0 ? Math.max(0, Math.round(entrance.delay ?? 0)) : stagger,
          duration,
          behavior: mapped.behavior,
          easing: entrance.easing,
          iterate: mapped.iterate,
          triggerSpid: paragraphIndex === 0 ? triggerOf(entrance.trigger) : undefined,
          build: paragraph !== undefined,
        })
      })
    }

    if (motion.emphasis) {
      const emphasis = motion.emphasis
      const duration = Math.max(120, Math.round(emphasis.duration ?? 600))
      const mapped = emphasisRow(emphasis.effect, spid, duration, emphasis.repeat)
      rows.push({
        spid, ...mapped, presetClass: 'emph', duration,
        start: startOf(emphasis.start, emphasis.trigger),
        delay: Math.max(0, Math.round(emphasis.delay ?? 0)),
        easing: emphasis.easing,
        triggerSpid: triggerOf(emphasis.trigger),
      })
    }

    if (motion.path) {
      const duration = Math.max(120, Math.round(motion.path.period ?? 1200))
      rows.push({
        spid, presetId: 42, presetClass: 'path', presetSubtype: 0,
        start: startOf(motion.path.start, motion.path.trigger),
        delay: 0, duration,
        repeat: motion.path.repeat ? 'indefinite' : undefined,
        autoReverse: true,
        behavior: animMotion(spid, duration, normalizedPath(motion.path.keyframes)),
        triggerSpid: triggerOf(motion.path.trigger),
      })
    }

    rows.push(...ambientRows(motion, spid, motion.ambient?.period ?? 3200))

    if (motion.exit) {
      const exit = motion.exit
      const duration = Math.max(120, Math.round(exit.duration ?? 500))
      const mapped = exitRow(exit.effect, spid, duration, exit.direction)
      rows.push({
        spid, ...mapped, presetClass: 'exit', duration,
        start: startOf(exit.start, exit.trigger),
        delay: Math.max(0, Math.round(exit.delay ?? 0)),
        easing: exit.easing,
        triggerSpid: triggerOf(exit.trigger),
      })
    }
  })
  return rows
}

/**
 * A wrapper owns one start trigger. Main-sequence wrappers either wait for a
 * click or begin with the slide; interactive wrappers begin immediately under
 * their onClick sequence. After-previous rows keep their cumulative delay on
 * the effect itself so the effect par stays a direct child of the wrapper.
 */
function buildGroups(rows: EffectRow[], mainSequence: boolean): { groups: TimingGroup[]; nextGrpId: number } {
  const groups: TimingGroup[] = []
  let current: TimingGroup | undefined
  let grpId = 0
  let elapsed = 0
  for (const row of rows) {
    if (!current || (mainSequence && row.start === 'on-click')) {
      current = {
        wrapperDelay: !mainSequence ? '0' : row.start === 'on-click' ? 'indefinite' : 'auto',
        grpId: grpId++,
        rows: [],
      }
      groups.push(current)
      elapsed = 0
    }
    if (mainSequence && row.start === 'after-previous' && current.rows.length > 0) {
      elapsed += row.delay
      current.rows.push({ ...row, delay: elapsed })
      elapsed += row.duration
    } else {
      current.rows.push(row)
      elapsed = Math.max(elapsed, row.delay + row.duration)
    }
  }
  return { groups, nextGrpId: grpId }
}

function groupRows(rows: EffectRow[]): { main: TimingGroup[]; interactive: Map<number, TimingGroup[]> } {
  const triggered = new Map<number, EffectRow[]>()
  const untriggered: EffectRow[] = []
  for (const row of rows) {
    if (row.triggerSpid === undefined) {
      untriggered.push(row)
      continue
    }
    const list = triggered.get(row.triggerSpid) ?? []
    list.push(row)
    triggered.set(row.triggerSpid, list)
  }
  const mainResult = buildGroups(untriggered, true)
  const interactive = new Map<number, TimingGroup[]>()
  let grpId = mainResult.nextGrpId
  for (const [spid, triggerRows] of triggered) {
    const result = buildGroups(triggerRows, false)
    interactive.set(spid, result.groups.map((group) => ({ ...group, grpId: grpId++ })))
  }
  return { main: mainResult.groups, interactive }
}

function effectXml(row: EffectRow, grpId: number, id: number, ids: Ids): string {
  const easing = row.easing ? ACCEL_DECEL[row.easing] : undefined
  const timing = [
    ` id="${id}"`,
    ` presetID="${row.presetId}"`,
    ` presetClass="${row.presetClass}"`,
    ` presetSubtype="${row.presetSubtype}"`,
    ` fill="hold" grpId="${grpId}"`,
    ` nodeType="${row.start === 'on-click' ? 'clickEffect' : row.start === 'with-previous' ? 'withEffect' : 'afterEffect'}"`,
    easing ? ` accel="${easing[0]}" decel="${easing[1]}"` : '',
    row.repeat === 'indefinite' ? ' repeatCount="indefinite"' : row.repeat ? ` repeatCount="${row.repeat * 1000}"` : '',
  ].join('')
  const conditions = `<p:stCondLst><p:cond delay="${row.delay}"/></p:stCondLst>`
  const iterate = row.iterate && row.iterate.interval > 0
    ? `<p:iterate type="${row.iterate.type}"><p:tmPct val="${row.iterate.interval}"/></p:iterate>`
    : ''
  const behavior = row.behavior(ids)
  return `<p:par><p:cTn${timing}>${conditions}${iterate}<p:childTnLst>${behavior}</p:childTnLst></p:cTn></p:par>`
}

function groupXml(group: TimingGroup, ids: Ids): string {
  const wrapperId = ids.next()
  const conditions = group.wrapperDelay === 'auto'
    ? '<p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond>'
    : `<p:cond delay="${group.wrapperDelay}"/>`
  const effects = group.rows.map((row) => effectXml(row, group.grpId, ids.next(), ids)).join('')
  return `<p:par><p:cTn id="${wrapperId}" fill="hold"><p:stCondLst>${conditions}</p:stCondLst>`
    + `<p:childTnLst>${effects}</p:childTnLst></p:cTn></p:par>`
}

function mainSequenceXml(groups: TimingGroup[], ids: Ids): string {
  const sequenceId = ids.next()
  const children = groups.map((group) => groupXml(group, ids)).join('')
  return `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${sequenceId}" dur="indefinite" nodeType="mainSeq">`
    + `<p:childTnLst>${children}</p:childTnLst></p:cTn>`
    + '<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
    + '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>'
    + '</p:seq>'
}

function interactiveSequenceXml(spid: number, groups: TimingGroup[], ids: Ids): string {
  const sequenceId = ids.next()
  const condition = `<p:cond evt="onClick" delay="0"><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cond>`
  const children = groups.map((group) => groupXml(group, ids)).join('')
  return `<p:seq concurrent="1" nextAc="seek"><p:cTn id="${sequenceId}" restart="whenNotActive" fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq">`
    + `<p:stCondLst>${condition}</p:stCondLst>`
    + '<p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync>'
    + `<p:childTnLst>${children}</p:childTnLst></p:cTn>`
    + `<p:nextCondLst>${condition}</p:nextCondLst></p:seq>`
}

/**
 * Build the complete `<p:timing>` element for one slide. Returns an empty
 * string when no entrance, emphasis, exit, path, or ambient effect is present.
 */
export function slideTiming(slide: SlideDefinition, shapeIds: Map<number, number>, _deck: DeckDefinition): string {
  const ids = new Ids()
  // The root and sequence ids come first so every id increases in document order.
  const rootId = ids.next()
  const rows = rowsForSlide(slide, shapeIds)
  if (rows.length === 0) return ''
  const { main, interactive } = groupRows(rows)
  const sequences = [
    ...(main.length ? [mainSequenceXml(main, ids)] : []),
    ...Array.from(interactive.entries()).map(([spid, groups]) => interactiveSequenceXml(spid, groups, ids)),
  ].join('')
  const buildIds = new Map<number, number>()
  const groups = [...main, ...Array.from(interactive.values()).flat()]
  for (const group of groups) {
    for (const row of group.rows) {
      if (row.build && !buildIds.has(row.spid)) buildIds.set(row.spid, group.grpId)
    }
  }
  const bldList = buildIds.size
    ? `<p:bldLst>${Array.from(buildIds.entries()).map(([spid, grpId]) => `<p:bldP spid="${spid}" grpId="${grpId}" build="p" animBg="1"/>`).join('')}</p:bldLst>`
    : ''
  return `<p:timing><p:tnLst><p:par><p:cTn id="${rootId}" dur="indefinite" restart="never" nodeType="tmRoot">`
    + `<p:childTnLst>${sequences}</p:childTnLst></p:cTn></p:par></p:tnLst>${bldList}</p:timing>`
}
