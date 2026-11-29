import fs from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import type { DeckDefinition, ElementDefinition, ImageElement, TextElement } from '../contract/types.js'
import { isSlideTransition, resolvedDuration } from '../contract/motion.js'
import { paletteValue } from '../linter/colors.js'
import { cameraForSlide, cameraState } from './camera.js'
import type { CameraState } from './camera.js'
import { resolveKinetic, tokenTimings } from './kinetic.js'
import { morphFlightsBySlide } from './flip.js'
import type { MorphFlight } from './flip.js'

export interface BrowserRenderOptions {
  directory?: string
  showChrome?: boolean
}

const require = createRequire(import.meta.url)
const FONT_CANDIDATES = [
  '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  '@fontsource-variable/inter/files/inter-latin-wght-normal.woff',
]

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function cssColor(value: string | undefined, deck: DeckDefinition, fallback: 'dominant' | 'secondary' | 'accent' | 'ink' | 'muted'): string {
  return paletteValue(value, deck.theme, fallback)
}

function baseStyle(element: ElementDefinition): string {
  const common = [
    `left:${(element.x / 1920) * 100}%`,
    `top:${(element.y / 1080) * 100}%`,
    `width:${(element.width / 1920) * 100}%`,
    `height:${(element.height / 1080) * 100}%`,
    `z-index:${element.zIndex ?? 1}`,
    `opacity:${element.opacity ?? 1}`,
  ]
  if (element.rotate) common.push(`transform:rotate(${element.rotate}deg)`)
  return common.join(';')
}

function shapeStyle(element: Extract<ElementDefinition, { type: 'box' | 'shape' }>, deck: DeckDefinition): string {
  const kind = element.shape ?? 'rect'
  const fill = element.fill ? cssColor(element.fill, deck, 'secondary') : 'transparent'
  const style = [baseStyle(element)]
  if (element.glass) {
    const blur = Math.max(0, element.glass.blur ?? 18)
    const alpha = Math.round(Math.max(0, Math.min(1, element.glass.opacity ?? 0.36)) * 100)
    const border = Math.max(0, element.glass.border ?? 1)
    const tint = element.fill ? fill : cssColor(element.stroke, deck, 'ink')
    style.push(`background-color:color-mix(in oklch, ${tint} ${alpha}%, transparent)`)
    style.push(`backdrop-filter:blur(${blur}px) saturate(155%)`)
    style.push(`-webkit-backdrop-filter:blur(${blur}px) saturate(155%)`)
    style.push(`border:${border}px solid color-mix(in oklch, ${cssColor(element.stroke, deck, 'ink')} 58%, white)`)
    style.push('box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 14px 42px rgba(0,0,0,.18)')
  } else {
    style.push(`background-color:${fill}`)
    if (element.stroke) {
      style.push(`border:${element.lineWidth ?? 1}pt solid ${cssColor(element.stroke, deck, 'ink')}`)
    } else if (kind === 'line') {
      style.push('border:0')
    }
  }
  if (kind === 'ellipse') style.push('border-radius:50%')
  else if (kind === 'roundRect') style.push(`border-radius:${element.radius ?? 24}px`)
  if (kind === 'triangle') style.push('clip-path:polygon(50% 0, 0 100%, 100% 100%)')
  if (kind === 'chevron') style.push('clip-path:polygon(0 0, 78% 0, 100% 50%, 78% 100%, 0 100%, 22% 50%)')
  if (kind === 'hexagon') style.push('clip-path:polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)')
  if (kind === 'line') style.push('min-height:1px')
  return style.join(';')
}

function textStyle(element: TextElement, deck: DeckDefinition): string {
  const fontSize = element.fontSize ?? 24
  const weight = typeof element.fontWeight === 'number'
    ? element.fontWeight
    : element.fontWeight === 'bold'
      ? 700
      : element.fontWeight === 'semibold'
        ? 600
        : element.fontWeight === 'medium'
          ? 500
          : 400
  const vertical = element.valign === 'top' ? 'flex-start' : element.valign === 'bottom' ? 'flex-end' : 'center'
  const horizontal = element.align === 'center' ? 'center' : element.align === 'right' ? 'flex-end' : 'flex-start'
  const style = [
    baseStyle(element),
    'display:flex',
    'flex-direction:column',
    `justify-content:${vertical}`,
    `align-items:${horizontal}`,
    `text-align:${element.align ?? 'left'}`,
    `color:${cssColor(element.color, deck, 'ink')}`,
    `font-family:${JSON.stringify(element.fontFace ?? 'Inter')},Inter,Aptos,Arial,sans-serif`,
    `font-size:calc(100cqw * ${(fontSize * 2) / 1920})`,
    `font-weight:${weight}`,
    `line-height:${element.lineSpacing ?? 1.08}`,
    'white-space:pre-wrap',
    'overflow:hidden',
  ]
  if (element.italic) style.push('font-style:italic')
  if (element.tabularNumbers) style.push('font-variant-numeric:tabular-nums')
  if (typeof element.letterSpacing === 'number') style.push(`letter-spacing:calc(100cqw * ${element.letterSpacing / 1920})`)
  return style.join(';')
}

const TEXT_UNIT_EFFECTS = new Set(['words', 'chars', 'typewriter'])

function animatedTextContent(element: TextElement): string | undefined {
  const byParagraph = Boolean(element.motion?.byParagraph)
  const effect = element.motion?.entrance?.effect
  if (!byParagraph && (!effect || !TEXT_UNIT_EFFECTS.has(effect))) return undefined
  let unit = 0
  const renderLine = (line: string): string => {
    if (byParagraph) return `<span class="vesp-unit vesp-para" data-unit="${unit++}">${escapeHtml(line)}</span>`
    const tokens = effect === 'chars' ? Array.from(line) : line.split(/(\s+)/)
    return tokens.map((token) => {
      if (!token) return ''
      if (/^\s+$/.test(token)) return escapeHtml(token)
      return `<span class="vesp-unit" data-unit="${unit++}">${escapeHtml(token)}</span>`
    }).join('')
  }
  return element.text.split(/\r?\n/).map(renderLine).join(byParagraph ? '' : '<br>')
}

/** Render spring tokens while preserving every authored space and line break. */
function kineticTextContent(element: TextElement): string {
  const text = element.text
  const tokens = tokenTimings(text, element.kinetic)
  if (tokens.length === 0) return escapeHtml(text).replace(/\r?\n/g, '<br>')
  const parts: string[] = []
  let cursor = 0
  const gap = (value: string): void => {
    parts.push(escapeHtml(value).replace(/\r?\n/g, '<br>'))
  }
  for (const token of tokens) {
    gap(text.slice(cursor, token.start))
    parts.push(`<span class="vesp-unit vesp-kinetic" data-unit="${token.index}">${escapeHtml(token.text)}</span>`)
    cursor = token.end
  }
  gap(text.slice(cursor))
  return parts.join('')
}

function dataAttributes(element: ElementDefinition): string {
  return [
    `data-element-id="${escapeHtml(element.id ?? '')}"`,
    element.morphId ? `data-morph-id="${escapeHtml(element.morphId)}"` : '',
    element.background ? 'data-background="true"' : '',
    `data-base-rotate="${element.rotate ?? 0}"`,
    `data-base-opacity="${element.opacity ?? 1}"`,
  ].filter(Boolean).join(' ')
}

function renderElement(element: ElementDefinition, deck: DeckDefinition): string {
  const attrs = dataAttributes(element)
  if (element.type === 'text') {
    const html = element.kinetic
      ? kineticTextContent(element)
      : animatedTextContent(element) ?? escapeHtml(element.text).replace(/\r?\n/g, '<br>')
    return `<div class="node text-node" ${attrs} style="${escapeHtml(textStyle(element, deck))}">${html}</div>`
  }
  if (element.type === 'image') {
    const image = element as ImageElement
    const style = [baseStyle(element), `border-radius:${image.radius ?? 0}px`].join(';')
    return `<div class="node image-node" ${attrs} style="${escapeHtml(style)}"><img src="${escapeHtml(image.src)}" alt="${escapeHtml(image.alt)}" style="object-fit:${image.fit ?? 'cover'}"></div>`
  }
  const shape = element as Extract<ElementDefinition, { type: 'box' | 'shape' }>
  const glass = shape.glass ? ' glass-node' : ''
  return `<div class="node shape-node${glass} shape-${shape.shape ?? 'rect'}" ${attrs} style="${escapeHtml(shapeStyle(shape, deck))}"></div>`
}

interface MotionDatum {
  id: string
  motion?: NonNullable<ElementDefinition['motion']>
  kinetic?: KineticDatum
}

interface TriggerDatum {
  triggerId: string
  at: number
  duration: number
}

interface KineticDatum {
  id: string
  preset: { damping: number; frequency: number }
  delay: number
  duration: number
  distance: number
  tokens: Array<{ index: number; delay: number; duration: number }>
}

interface SlideDatum {
  duration: number
  transition: string
  direction: string
  easing: string
  camera: CameraState
  kinetic: KineticDatum[]
  elements: MotionDatum[]
  triggers: TriggerDatum[]
  flights: MorphFlight[]
}

function motionData(deck: DeckDefinition): SlideDatum[] {
  const flights = morphFlightsBySlide(deck)
  return deck.slides.map((slide, index) => {
    const kinetic: KineticDatum[] = slide.elements
      .filter((element): element is TextElement => element.type === 'text' && Boolean(element.kinetic))
      .map((element) => {
        const spec = resolveKinetic(element.kinetic)
        return {
          id: element.id ?? '',
          preset: { ...spec.preset },
          delay: spec.delay,
          duration: spec.duration,
          distance: spec.distance,
          tokens: tokenTimings(element.text, element.kinetic)
            .map((token) => ({ index: token.index, delay: token.delay, duration: token.duration })),
        }
      })
    const triggers: TriggerDatum[] = []
    for (const element of slide.elements) {
      const motion = element.motion
      if (!motion) continue
      const effects = [motion.entrance, motion.emphasis, motion.exit].filter(Boolean)
        .map((effect) => effect as { trigger?: string; delay?: number; duration?: number })
      if (motion.path?.trigger) {
        effects.push({ trigger: motion.path.trigger, delay: 0, duration: motion.path.period })
      }
      for (const effect of effects) {
        if (effect.trigger) triggers.push({
          triggerId: effect.trigger,
          at: Math.max(0, Math.round(effect.delay ?? 0)),
          duration: Math.max(120, Math.round(effect.duration ?? 600)),
        })
      }
    }
    return {
      duration: resolvedDuration(slide.duration),
      transition: isSlideTransition(slide.transition) ? slide.transition : 'fade',
      direction: slide.slideMotion?.direction ?? 'right',
      easing: slide.slideMotion?.easing ?? 'out-expo',
      camera: cameraState(cameraForSlide(deck, index, 1)),
      kinetic,
      elements: slide.elements
        .filter((element) => element.motion || ('kinetic' in element && element.kinetic))
        .map((element) => ({
          id: element.id ?? '',
          ...(element.motion ? { motion: element.motion } : {}),
          ...('kinetic' in element && element.kinetic
            ? { kinetic: kinetic.find((item) => item.id === (element.id ?? '')) }
            : {}),
        })),
      triggers,
      flights: flights[index] ?? [],
    }
  })
}

async function inlineImageSources(deck: DeckDefinition, directory: string): Promise<DeckDefinition> {
  const slides = await Promise.all(deck.slides.map(async (slide) => {
    const elements = await Promise.all(slide.elements.map(async (element) => {
      if (element.type !== 'image' || !element.src || element.src.startsWith('data:')) return element
      if (/^(?:https?:)?\/\//i.test(element.src)) return element
      const absolute = path.resolve(directory, element.src)
      const buffer = await fs.readFile(absolute)
      const extension = path.extname(absolute).toLowerCase()
      const mime = extension === '.svg' ? 'image/svg+xml'
        : extension === '.png' ? 'image/png'
          : extension === '.webp' ? 'image/webp'
            : extension === '.gif' ? 'image/gif'
              : extension === '.avif' ? 'image/avif'
                : 'image/jpeg'
      return { ...element, src: `data:${mime};base64,${buffer.toString('base64')}` }
    }))
    return { ...slide, elements }
  }))
  return { ...deck, slides }
}

async function interFontFace(): Promise<string> {
  for (const candidate of FONT_CANDIDATES) {
    try {
      const file = require.resolve(candidate)
      const font = await fs.readFile(file)
      const extension = path.extname(file) === '.woff' ? 'font/woff' : 'font/woff2'
      return `@font-face{font-family:Inter;src:url(data:${extension};base64,${font.toString('base64')}) format("woff2");font-style:normal;font-weight:100 900;font-display:block}`
    } catch {
      // A system font remains an offline fallback if the optional font asset is unavailable.
    }
  }
  return ''
}

const BASE_CSS = `
:root{color-scheme:dark;--vesp-ease:cubic-bezier(0.16,1,0.3,1)}
*{box-sizing:border-box}
html,body{width:100%;height:100%;margin:0;overflow:hidden;background:#08090d;color:#f3f1eb;font-family:Inter,Aptos,Arial,sans-serif}
body{display:grid;place-items:center}
#viewport{position:relative;width:100vw;height:100dvh;display:grid;place-items:center;overflow:hidden}
#stage{position:relative;width:min(100vw,calc(100dvh * 16 / 9));aspect-ratio:16/9;container-type:size;overflow:hidden;background:#111;isolation:isolate;perspective:1600px;box-shadow:0 32px 120px rgba(0,0,0,.38)}
.slide{position:absolute;inset:0;display:none;opacity:1;overflow:hidden;backface-visibility:hidden;transform-style:preserve-3d;will-change:transform,opacity,clip-path,filter}
.slide.active{display:block}
.world{position:absolute;inset:0;transform-origin:0 0;transform-style:preserve-3d;will-change:transform;backface-visibility:hidden}
.flight-layer{position:absolute;inset:0;pointer-events:none;transform-origin:0 0;transform-style:preserve-3d;will-change:transform;z-index:9000}
.node{position:absolute;box-sizing:border-box;will-change:transform,opacity,filter}
.text-node{padding:0;overflow:hidden}
.shape-node{overflow:hidden}
.image-node{overflow:hidden}
.image-node img{display:block;width:100%;height:100%;object-position:center}
.vesp-unit{display:inline-block;will-change:transform,opacity}
.vesp-kinetic{transform-origin:50% 100%}
.vesp-para{display:block;width:100%;padding:0.12em 0}
.morph-flight{position:absolute!important;pointer-events:none!important;transform-origin:top left!important;will-change:transform,opacity,background-color,color;z-index:9999!important;backface-visibility:hidden}
.chrome{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:20000;display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid rgba(255,255,255,.12);border-radius:999px;background:rgba(15,16,20,.78);backdrop-filter:blur(18px);font:500 13px/1 Inter,Aptos,Arial,sans-serif;color:#f4f1ea;box-shadow:0 8px 32px rgba(0,0,0,.3)}
.chrome button{width:36px;height:36px;border:0;border-radius:50%;background:rgba(255,255,255,.09);color:inherit;font:inherit;cursor:pointer;transition:background 180ms var(--vesp-ease),transform 180ms var(--vesp-ease)}
.chrome button:hover{background:rgba(255,255,255,.18);transform:translateY(-1px)}
.chrome button:focus-visible{outline:2px solid #e5b963;outline-offset:2px}
.chrome .count{min-width:58px;text-align:center;font-variant-numeric:tabular-nums;color:rgba(255,255,255,.78)}
.chrome .progress{width:92px;height:2px;overflow:hidden;background:rgba(255,255,255,.18);border-radius:2px}
.chrome .progress span{display:block;width:0;height:100%;background:#e5b963;transition:width 400ms var(--vesp-ease)}
.chrome .hint{padding:0 4px;color:rgba(255,255,255,.56);white-space:nowrap}
.morph-flight img{width:100%;height:100%;object-fit:inherit}
@media (prefers-reduced-motion:reduce){.chrome button{transition-duration:0ms}}
@media print{@page{size:16in 9in;margin:0}html,body,#viewport{width:auto;height:auto;display:block;overflow:visible;background:#fff}#viewport{position:static}#stage{width:16in;height:auto;aspect-ratio:auto;overflow:visible;box-shadow:none;container-type:size}.slide{display:block!important;position:relative;width:16in;height:9in;opacity:1!important;page-break-after:always;break-after:page}.chrome{display:none!important}}
`

/**
 * Seek-safe browser runtime. Every visual property is recomputed from a slide
 * clock, never from CSS animations, so `__vespSeek(index, t)` always yields the
 * same frame. That is what makes MP4 and deterministic verification possible.
 */
const CLIENT_SCRIPT = `
(function(){
  var stage=document.getElementById('stage');
  var flightLayer=document.createElement('div');
  flightLayer.className='flight-layer';
  stage.appendChild(flightLayer);
  var slides=Array.from(document.querySelectorAll('.slide'));
  var dataNode=document.getElementById('vesp-motion-data');
  var DATA=[];
  try{DATA=JSON.parse(dataNode&&dataNode.textContent||'[]');}catch(error){DATA=[];}
  var reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  var count=document.getElementById('slide-count');
  var progress=document.querySelector('.progress span');
  var current=0;
  var fromIndex=0;
  var animating=false;
  var paused=false;
  var flights=[];
  var raf=null;
  var started=0;

  function clamp(value,min,max){return Math.max(min,Math.min(max,value));}
  function clamp01(value){return clamp(value,0,1);}
  function lerp(a,b,t){return a+(b-a)*t;}
  function number(value,fallback){return typeof value==='number'&&isFinite(value)?value:fallback;}
  function rgb(value){
    var text=String(value||'');
    var hex=/^#?([0-9a-f]{6})$/i.exec(text);
    if(hex){var bits=parseInt(hex[1],16);return [(bits>>16)&255,(bits>>8)&255,bits&255];}
    var match=/rgba?\\(([^)]+)\\)/.exec(text);
    if(!match)return null;
    var parts=match[1].split(',').map(Number);
    return [number(parts[0],0),number(parts[1],0),number(parts[2],0)];
  }
  function mixColor(a,b,t){
    var x=rgb(a),y=rgb(b);
    if(!x&&!y)return 'transparent';
    if(!x)return t<1?'transparent':y;
    if(!y)return t<1?x:'transparent';
    return 'rgb('+Math.round(lerp(x[0],y[0],t))+','+Math.round(lerp(x[1],y[1],t))+','+Math.round(lerp(x[2],y[2],t))+')';
  }

  var CURVES={
    linear:[0,0,1,1],ease:[0.25,0.1,0.25,1],'ease-in':[0.42,0,1,1],
    'ease-out':[0,0,0.58,1],'ease-in-out':[0.42,0,0.58,1],
    'out-expo':[0.16,1,0.3,1],'out-quint':[0.22,1,0.36,1],
    'out-cubic':[0.33,1,0.68,1],'in-out-cubic':[0.65,0,0.35,1],
    spring:[0.34,1.56,0.64,1],snap:[0.85,0,0.15,1]
  };
  function bezier(curve,x){
    var cx=3*curve[0],bx=3*(curve[2]-curve[0])-cx,ax=1-cx-bx;
    var cy=3*curve[1],by=3*(curve[3]-curve[1])-cy,ay=1-cy-by;
    var t=x;
    for(var i=0;i<12;i+=1){
      var estimate=((ax*t+bx)*t+cx)*t-x;
      var derivative=(3*ax*t+2*bx)*t+cx;
      if(Math.abs(derivative)<1e-6)break;
      t=clamp01(t-estimate/derivative);
    }
    return ((ay*t+by)*t+cy)*t;
  }
  function ease(name,t){return bezier(CURVES[name]||CURVES['out-expo'],clamp01(t));}

  var DEFAULT_CAMERA={x:960,y:540,zoom:1,rotate:0};
  function slideDatum(index){return DATA[index]||{duration:1100,transition:'fade',direction:'right',easing:'out-expo',camera:DEFAULT_CAMERA,kinetic:[],elements:[],triggers:[],flights:[]};}
  function cameraOf(index){var value=slideDatum(index).camera||DEFAULT_CAMERA;return {x:number(value.x,960),y:number(value.y,540),zoom:number(value.zoom,1)||1,rotate:number(value.rotate,0)};}
  function cameraBetween(from,to,p){
    var a=cameraOf(from),b=cameraOf(to);
    if(from===to||p>=1)return b;
    var turn=b.rotate-a.rotate;
    turn=((turn+180)%360+360)%360-180;
    return {x:a.x+(b.x-a.x)*p,y:a.y+(b.y-a.y)*p,zoom:a.zoom+(b.zoom-a.zoom)*p,rotate:a.rotate+turn*p};
  }
  function applyCamera(node,camera){
    if(!node)return;
    var sx=stage.clientWidth/1920,sy=stage.clientHeight/1080;
    var pieces=['translate('+(960*sx)+'px,'+(540*sy)+'px)'];
    if(camera.rotate)pieces.push('rotate('+camera.rotate+'deg)');
    pieces.push('scale('+camera.zoom+')');
    pieces.push('translate('+(-camera.x*sx)+'px,'+(-camera.y*sy)+'px)');
    node.style.transform=pieces.join(' ');
  }
  function springStep(preset,p){
    p=clamp01(p);
    if(p<=0)return 0;
    if(p>=1)return 1;
    var zeta=clamp(number(preset&&preset.damping,0.45),0.01,0.98);
    var omega=Math.max(0.1,number(preset&&preset.frequency,13));
    var damped=omega*Math.sqrt(1-zeta*zeta);
    return 1-Math.exp(-zeta*omega*p)*(Math.cos(damped*p)+(zeta*omega/damped)*Math.sin(damped*p));
  }
  function nodeMap(slide){
    var map={};
    Array.prototype.forEach.call(slide.querySelectorAll('[data-element-id]'),function(node){map[node.getAttribute('data-element-id')]=node;});
    return map;
  }
  function identity(){return {x:0,y:0,scale:1,rotate:0,rotateY:0,opacity:1,blur:0,clip:'',perspective:''};}
  function applyTransform(node,state){
    var baseRotate=number(parseFloat(node.getAttribute('data-base-rotate')),0);
    var baseOpacity=number(parseFloat(node.getAttribute('data-base-opacity')),1);
    var pieces=[];
    if(state.x||state.y)pieces.push('translate('+state.x+'px,'+state.y+'px)');
    if(state.perspective)pieces.push(state.perspective);
    if(state.rotateY)pieces.push('rotateY('+state.rotateY+'deg)');
    if(state.rotate||baseRotate)pieces.push('rotate('+(state.rotate+baseRotate)+'deg)');
    if(state.scale!==1)pieces.push('scale('+state.scale+')');
    node.style.transform=pieces.length?pieces.join(' '):'none';
    node.style.opacity=String(clamp(baseOpacity*state.opacity,0,1));
    node.style.filter=state.blur>0?'blur('+state.blur+'px)':'none';
    node.style.clipPath=state.clip||'none';
    node.style.visibility='visible';
  }
  function resetNode(node){applyTransform(node,identity());}

  function entranceState(entrance,elapsed,units,total){
    var state=identity();
    if(!entrance||entrance.effect==='none')return state;
    var effect=entrance.effect;
    var distance=number(entrance.distance,48);
    var start=identity();
    if(effect==='fade')start.opacity=0;
    else if(effect==='rise')start.y=distance;
    else if(effect==='fall')start.y=-distance;
    else if(effect==='slide-left')start.x=-distance;
    else if(effect==='slide-right')start.x=distance;
    else if(effect==='slide-up')start.y=distance;
    else if(effect==='slide-down')start.y=-distance;
    else if(effect==='scale')start.scale=0.62;
    else if(effect==='pop')start.scale=1.24;
    else if(effect==='zoom'){start.scale=0.45;start.blur=10;start.opacity=0.35;}
    else if(effect==='blur'){start.blur=16;start.opacity=0.4;}
    else if(effect==='flip')start.rotateY=-78;
    else if(effect==='reveal')start.clip='inset(0 100% 0 0)';
    else if(effect==='wipe')start.clip='inset(0 0 0 100%)';
    else if(effect==='drift'){start.x=-distance;start.y=distance*0.5;start.opacity=0;}
    if(entrance.from){
      if(typeof entrance.from.x==='number')start.x=entrance.from.x;
      if(typeof entrance.from.y==='number')start.y=entrance.from.y;
      if(typeof entrance.from.scale==='number')start.scale=entrance.from.scale;
      if(typeof entrance.from.rotate==='number')start.rotate=entrance.from.rotate;
      if(typeof entrance.from.opacity==='number')start.opacity=entrance.from.opacity;
      if(typeof entrance.from.blur==='number')start.blur=entrance.from.blur;
    }
    var delay=number(entrance.delay,0);
    var duration=Math.max(1,number(entrance.duration,620));
    var stagger=number(entrance.stagger,0);
    var keyword=entrance.effect;
    if(units&&total>1){
      var textEffects={words:true,chars:true,typewriter:true};
      delay=delay+units*stagger;
      start.opacity=0;
      if(textEffects[keyword]){
        start.x=keyword==='typewriter'?8:start.x;
        start.y=keyword==='typewriter'?0:start.y;
        start.scale=1;
        start.clip='';
        start.blur=0;
      }
    }
    var t=ease(entrance.easing||'out-expo',(elapsed-delay)/duration);
    state.x=lerp(start.x,0,t);
    state.y=lerp(start.y,0,t);
    state.scale=lerp(start.scale,1,t);
    state.rotate=lerp(start.rotate,0,t);
    state.rotateY=lerp(start.rotateY,0,t);
    state.opacity=lerp(start.opacity,1,t);
    state.blur=lerp(start.blur,0,t);
    if(start.clip){
      var inset=/inset\\(0 ([\\d.]+)% 0 0\\)/.exec(start.clip);
      if(inset)state.clip='inset(0 '+(number(parseFloat(inset[1]),100)*(1-t))+'% 0 0)';
      var right=/inset\\(0 0 0 ([\\d.]+)%\\)/.exec(start.clip);
      if(right)state.clip='inset(0 0 0 '+(number(parseFloat(right[1]),100)*(1-t))+'%)';
    }
    return state;
  }

  function pathState(path,progress,duration){
    var state=identity();
    if(!path||!path.keyframes||path.keyframes.length<2)return state;
    var frames=path.keyframes;
    var period=number(path.period,duration);
    var p=path.repeat?clamp01((progress*duration)%period/period):clamp01(progress);
    var left=frames[0],right=frames[frames.length-1];
    for(var i=0;i<frames.length-1;i+=1){
      if(p>=frames[i].at&&p<=frames[i+1].at){left=frames[i];right=frames[i+1];break;}
    }
    var span=Math.max(1e-6,right.at-left.at);
    var t=ease(right.easing||left.easing||'in-out-cubic',(p-left.at)/span);
    var fields=['x','y','scale','rotate','opacity','blur'];
    for(var f=0;f<fields.length;f+=1){
      var key=fields[f];
      if(typeof left[key]==='number'||typeof right[key]==='number'){
        var fallback=key==='scale'||key==='opacity'?1:0;
        state[key]=lerp(number(left[key],fallback),number(right[key],fallback),t);
      }
    }
    return state;
  }

  function ambientState(ambient,time){
    var state=identity();
    if(!ambient||ambient.effect==='none')return state;
    var period=Math.max(1,number(ambient.period,3200));
    var amplitude=number(ambient.amplitude,24);
    var phase=2*Math.PI*((time%period)/period);
    var wave=Math.sin(phase);
    switch(ambient.effect){
      case 'float':state.y=-amplitude*wave;break;
      case 'pulse':state.scale=1+amplitude/240*wave;break;
      case 'spin':state.rotate=360*(time%period)/period;break;
      case 'orbit':state.x=amplitude*Math.cos(phase);state.y=amplitude*0.45*wave;break;
      case 'sway':state.rotate=amplitude/3*wave;break;
      case 'breathe':state.scale=1+amplitude/600*wave;state.opacity=0.9+0.1*wave;break;
      case 'shimmer':state.blur=Math.max(0,amplitude/12*wave);break;
    }
    return state;
  }

  function emphasisState(emphasis,elapsed){
    var state=identity();
    if(!emphasis||emphasis.effect==='none')return state;
    var delay=number(emphasis.delay,0);
    var duration=Math.max(1,number(emphasis.duration,600));
    var repeat=emphasis.repeat;
    var p;
    if(repeat==='indefinite'||(typeof repeat==='number'&&repeat>0)){
      var span=duration*(typeof repeat==='number'?repeat:1);
      p=span>0?Math.max(0,elapsed-delay)%span/duration:0;
    }else{
      p=clamp01((elapsed-delay)/duration);
    }
    if(elapsed<delay)return state;
    var e=ease(emphasis.easing||'out-expo',p);
    var wave=Math.sin(p*Math.PI);
    switch(emphasis.effect){
      case 'pulse':state.scale=1+0.18*wave;break;
      case 'grow':state.scale=1+0.4*wave;break;
      case 'spin':state.rotate=360*e;break;
      case 'teeter':state.rotate=14*wave;break;
      case 'blink':state.opacity=1-0.8*wave;break;
    }
    return state;
  }

  function exitState(exit,elapsed){
    var state=identity();
    if(!exit||exit.effect==='none')return state;
    var delay=number(exit.delay,0);
    var duration=Math.max(1,number(exit.duration,500));
    var p=clamp01((elapsed-delay)/duration);
    if(elapsed<delay)return state;
    var e=ease(exit.easing||'out-expo',p);
    var distance=72;
    switch(exit.effect){
      case 'fade':case 'disappear':state.opacity=1-e;break;
      case 'fly-out':
        var direction=exit.direction||'right';
        if(direction==='left')state.x=-distance*e;
        else if(direction==='up')state.y=-distance*e;
        else if(direction==='down')state.y=distance*e;
        else state.x=distance*e;
        state.opacity=1-e*0.45;
        break;
      case 'zoom':state.scale=1-0.6*e;state.opacity=1-e;break;
      case 'wipe':state.clip='inset(0 0 '+(e*100)+'% 0)';break;
    }
    return state;
  }

  function combine(a,b){
    return {
      x:a.x+b.x,y:a.y+b.y,scale:a.scale*b.scale,rotate:a.rotate+b.rotate,
      rotateY:a.rotateY+b.rotateY,opacity:clamp01(a.opacity*b.opacity),
      blur:a.blur+b.blur,clip:a.clip||b.clip,perspective:a.perspective||b.perspective
    };
  }

  function transitionState(name,p,direction,easing){
    var from=identity(),to=identity();
    var e=ease(easing||'out-expo',p);
    var vertical=direction==='up'||direction==='down';
    var positive=direction==='right'||direction==='down';
    var axis=vertical?'Y':'X';
    var sign=positive?1:-1;
    var shift=function(value){return 'translate'+axis+'('+(value)+'%)';};
    var cssEase='cubic-bezier(0.16,1,0.3,1)';
    switch(name){
      case 'fade':
        from.opacity=1-e;to.opacity=e;break;
      case 'morph':
        from.opacity=1-e;to.opacity=e;
        from.scale=1+e*0.02;to.scale=1.02-e*0.02;break;
      case 'push':
        from.transformHint=shift(-sign*e*100);to.transformHint=shift(sign*(1-e)*100);break;
      case 'slide':case 'cover':
        to.transformHint=shift(sign*(1-e)*100);break;
      case 'wipe':
        to.clip='inset(0 0 0 '+(positive?(1-e)*100:0)+'%)';
        if(!positive)to.clip='inset(0 '+(1-e)*100+'% 0 0)';
        break;
      case 'reveal':
        to.clip='circle('+(e*150)+'% at 50% 50%)';to.scale=1.04-e*0.04;break;
      case 'zoom':
        from.opacity=1-e;from.scale=1+e*0.08;
        to.opacity=e;to.scale=0.72+e*0.28;break;
      case 'flip':
        from.opacity=1-e;from.rotateY=e*82;
        to.opacity=e;to.rotateY=(e-1)*82;
        from.perspective='perspective(1600px)';to.perspective='perspective(1600px)';break;
      case 'rise':
        from.opacity=1-e;from.y=-e*48;
        to.opacity=e;to.y=(1-e)*88;break;
      case 'depth':
        from.opacity=1-e;
        to.opacity=e;to.scale=0.82+e*0.18;
        to.perspective='perspective(1200px) translateZ('+((e-1)*620)+'px)';break;
      case 'curtain':
        to.clip='inset(0 '+(1-e)*50+'% 0 '+(1-e)*50+'%)';break;
      case 'dissolve':
        from.opacity=1-e;from.blur=e*10;
        to.opacity=e;to.blur=(1-e)*12;break;
      case 'glitch':
        from.x=Math.sin(p*84)*10*(1-e);to.x=Math.sin(p*66+1)*8*e;
        to.opacity=e;to.clip='inset(0 0 '+Math.floor((1-e)*7)*4+'% 0)';break;
      default:break;
    }
    return {from:from,to:to};
  }

  function slideStyle(slide,state){
    var pieces=[];
    if(state.x||state.y)pieces.push('translate('+state.x+'px,'+state.y+'px)');
    if(state.transformHint)pieces.push(state.transformHint);
    if(state.perspective)pieces.push(state.perspective);
    if(state.rotateY)pieces.push('rotateY('+state.rotateY+'deg)');
    if(state.scale!==1)pieces.push('scale('+state.scale+')');
    slide.style.transform=pieces.length?pieces.join(' '):'none';
    slide.style.opacity=String(clamp01(state.opacity));
    slide.style.filter=state.blur>0?'blur('+state.blur+'px)':'none';
    slide.style.clipPath=state.clip||'none';
  }

  function worldOf(slide){return slide&&slide.querySelector('.world');}
  function findNode(slide,id){
    var found=null;
    Array.prototype.forEach.call(slide.querySelectorAll('[data-element-id]'),function(node){
      if(!found&&node.getAttribute('data-element-id')===id)found=node;
    });
    return found;
  }
  /** Create FLIP clones from authored canvas geometry, never from viewport rects. */
  function makeFlights(from,to){
    var datum=slideDatum(slides.indexOf(to));
    if(reduced.matches||!datum.flights||!datum.flights.length)return;
    var sx=stage.clientWidth/1920,sy=stage.clientHeight/1080;
    datum.flights.forEach(function(flight){
      var source=findNode(from,flight.sourceId),target=findNode(to,flight.targetId);
      if(!source||!target||!flight.last.width||!flight.last.height)return;
      var clone=source.cloneNode(true);
      clone.removeAttribute('id');
      clone.classList.add('morph-flight');
      clone.style.display='block';
      clone.style.transition='none';
      clone.style.left=(flight.last.x*sx)+'px';
      clone.style.top=(flight.last.y*sy)+'px';
      clone.style.width=(flight.last.width*sx)+'px';
      clone.style.height=(flight.last.height*sy)+'px';
      clone.style.right='auto';clone.style.bottom='auto';
      flightLayer.appendChild(clone);
      target.style.visibility='hidden';
      flights.push({node:clone,target:target,flight:flight,scaleX:sx,scaleY:sy});
    });
  }
  function renderFlights(p){
    if(!flights.length)return;
    applyCamera(flightLayer,cameraBetween(fromIndex,current,p));
    flights.forEach(function(item){
      var flight=item.flight,last=flight.last,first=flight.first;
      var elapsed=p*slideDatum(flight.toSlide).duration;
      var e=ease(flight.easing,clamp01(elapsed/Math.max(1,flight.duration)));
      var props=flight.properties||[];
      var has=function(name){return props.indexOf(name)>=0;};
      var x=has('x')?lerp(first.x-last.x,0,e)*item.scaleX:0;
      var y=has('y')?lerp(first.y-last.y,0,e)*item.scaleY:0;
      var scaleX=has('scale')&&last.width>0?lerp(first.width/last.width,1,e):1;
      var scaleY=has('scale')&&last.height>0?lerp(first.height/last.height,1,e):1;
      var rotate=has('rotate')?lerp(first.rotate-last.rotate,0,e):0;
      var pieces=[];
      if(x||y)pieces.push('translate('+x+'px,'+y+'px)');
      if(rotate)pieces.push('rotate('+rotate+'deg)');
      if(scaleX!==1||scaleY!==1)pieces.push('scale('+scaleX+','+scaleY+')');
      item.node.style.transform=pieces.length?pieces.join(' '):'none';
      item.node.style.opacity=String(clamp01(has('opacity')?lerp(first.opacity,last.opacity,e):last.opacity));
      item.node.style.borderRadius=(has('borderRadius')?lerp(first.radius,last.radius,e):last.radius)*item.scaleX+'px';
      item.node.style.backgroundColor=has('color')?mixColor(first.background,last.background,e):last.background;
      item.node.style.color=has('color')?mixColor(first.color,last.color,e):last.color;
    });
  }
  function clearFlights(){
    flights.forEach(function(flight){flight.target.style.visibility='';flight.node.remove();});
    flights=[];
    flightLayer.style.transform='none';
  }

  function renderNodes(slide,progress,timeMs){
    var datum=slideDatum(slides.indexOf(slide));
    var map=nodeMap(slide);
    var elapsed=progress*datum.duration;
    Object.keys(map).forEach(function(id){
      var node=map[id];
      var config=(datum.elements||[]).find(function(item){return item.id===id;});
      if(!config||(!config.motion&&!config.kinetic)){resetNode(node);return;}
      var motion=config.motion||{};
      var kinetic=config.kinetic;
      var units=node.querySelectorAll('.vesp-unit');
      var splitText=!kinetic&&units.length&&(
        (motion.entrance&&['words','chars','typewriter'].indexOf(motion.entrance.effect)>=0)||motion.byParagraph
      );
      var state=identity();
      if(motion.path)state=combine(state,pathState(motion.path,progress,datum.duration));
      if(!kinetic&&motion.entrance)state=combine(state,entranceState(motion.entrance,elapsed,0,0));
      if(!reduced.matches&&motion.emphasis)state=combine(state,emphasisState(motion.emphasis,elapsed));
      if(!reduced.matches&&motion.exit)state=combine(state,exitState(motion.exit,elapsed));
      if(!reduced.matches&&motion.ambient&&progress>=0.999)state=combine(state,ambientState(motion.ambient,timeMs));
      applyTransform(node,state);
      if(kinetic){
        var tokens=kinetic.tokens||[];
        Array.prototype.forEach.call(units,function(unit,index){
          var token=tokens[index]||{delay:number(kinetic.delay,0)+index*90,duration:number(kinetic.duration,620)};
          var value=reduced.matches?1:springStep(kinetic.preset,(elapsed-number(token.delay,0))/Math.max(1,number(token.duration,620)));
          var lift=(1-value)*number(kinetic.distance,36);
          unit.style.transform='translate('+lift*0.12+'px,'+lift+'px) scale('+(0.9+0.1*value)+')';
          unit.style.opacity=String(clamp01(value));
          unit.style.visibility='visible';
        });
      } else if(splitText){
        var unitMotion=motion.entrance||{effect:'fade',delay:0,duration:560};
        if(motion.byParagraph&&!number(unitMotion.stagger,0))unitMotion=Object.assign({},unitMotion,{stagger:420});
        Array.prototype.forEach.call(units,function(unit,index){
          applyTransform(unit,entranceState(unitMotion,elapsed,index+1,units.length));
        });
      }
    });
  }

  function update(){
    if(count)count.textContent=String(current+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
    if(progress)progress.style.width=((current+1)/Math.max(1,slides.length)*100)+'%';
    slides.forEach(function(slide,index){slide.setAttribute('aria-hidden',index===current?'false':'true');});
    document.title=(slides[current]&&slides[current].getAttribute('data-title')||'Vesp deck')+' · Vesp';
  }

  function renderFrame(from,to,p,timeMs){
    var toIndex=slides.indexOf(to),fromIndex=slides.indexOf(from);
    var datum=slideDatum(toIndex);
    slides.forEach(function(slide,index){
      var active=index===toIndex||index===fromIndex;
      slide.style.display=active?'block':'none';
      slide.classList.toggle('active',index===toIndex);
    });
    var camera=cameraBetween(slides.indexOf(from),toIndex,p);
    applyCamera(worldOf(from),camera);
    applyCamera(worldOf(to),camera);
    if(from===to){
      slideStyle(to,identity());
      renderNodes(to,p,timeMs);
      return;
    }
    var state=transitionState(datum.transition,p,datum.direction,datum.easing);
    slideStyle(from,state.from);
    slideStyle(to,state.to);
    renderNodes(from,1,timeMs);
    renderNodes(to,p,timeMs);
    renderFlights(p);
  }

  function finalize(index){
    clearFlights();
    current=clamp(index,0,slides.length-1);
    fromIndex=current;
    animating=false;
    slides.forEach(function(slide,i){
      slide.classList.toggle('active',i===current);
      slide.style.display=i===current?'block':'none';
      slide.style.transform='none';
      slide.style.opacity='1';
      slide.style.filter='none';
      slide.style.clipPath='none';
      applyCamera(worldOf(slide),cameraOf(i));
    });
    renderNodes(slides[current],1,performance.now());
    update();
  }
  function setSlide(index){
    if(raf){cancelAnimationFrame(raf);raf=null;}
    finalize(index);
    if(!paused&&!reduced.matches)raf=requestAnimationFrame(tick);
  }

  function startTransition(index){
    var target=clamp(index,0,slides.length-1);
    if(target===current||!slides.length)return false;
    var from=slides[current],to=slides[target];
    fromIndex=current;
    current=target;
    animating=true;
    to.style.display='block';from.style.display='block';
    slideStyle(from,identity());slideStyle(to,identity());
    renderNodes(from,1,performance.now());renderNodes(to,1,performance.now());
    makeFlights(from,to);
    started=performance.now();
    update();
    return true;
  }
  function tick(now){
    if(!animating&&!paused&&!reduced.matches){
      renderFrame(slides[current],slides[current],1,now);
      raf=requestAnimationFrame(tick);
      return;
    }
    if(!animating){raf=null;return;}
    var duration=slideDatum(current).duration;
    var p=clamp01((now-started)/duration);
    renderFrame(slides[fromIndex],slides[current],p,now);
    if(p>=1){finalize(current);raf=null;return;}
    raf=requestAnimationFrame(tick);
  }
  function goToSlide(index,animate){
    if(reduced.matches||animate===false){
      setSlide(index);
      return Promise.resolve();
    }
    if(!startTransition(index))return Promise.resolve();
    if(raf)cancelAnimationFrame(raf);
    raf=requestAnimationFrame(tick);
    var duration=slideDatum(current).duration;
    return new Promise(function(resolve){setTimeout(function(){if(animating)finalize(current);resolve();},duration+40);});
  }
  // Pure seek: the frame depends only on (slide, time), never on where the
  // player happens to be. Capture needs the incoming transition and camera
  // interpolation even when the target is already the current slide.
  function seek(index,t){
    if(raf){cancelAnimationFrame(raf);raf=null;}
    clearFlights();
    var target=clamp(index,0,slides.length-1);
    var duration=slideDatum(target).duration;
    var time=number(t,0);
    var p=clamp01(time/duration);
    if(p>=1){finalize(target);return;}
    var from=Math.max(0,target-1);
    fromIndex=from;current=target;animating=false;
    if(from!==target)makeFlights(slides[from],slides[target]);
    renderFrame(slides[from],slides[target],p,time);
    update();
  }

  function bindTriggers(){
    slides.forEach(function(slide,index){
      var datum=slideDatum(index);
      (datum.triggers||[]).forEach(function(trigger){
        var target=slide.querySelector('[data-element-id="'+trigger.triggerId+'"]');
        if(!target)return;
        target.style.cursor='pointer';
        target.setAttribute('role','button');
        target.addEventListener('click',function(event){
          event.stopPropagation();
          setSlide(index);
          window.__vespSeek(index,trigger.at+trigger.duration*0.6);
        });
      });
    });
  }
  bindTriggers();

  document.querySelector('[data-action="previous"]')?.addEventListener('click',function(){void goToSlide(current-1,true);});
  document.querySelector('[data-action="next"]')?.addEventListener('click',function(){void goToSlide(current+1,true);});
  document.querySelector('[data-action="fullscreen"]')?.addEventListener('click',function(){if(document.fullscreenElement)document.exitFullscreen();else stage.requestFullscreen?.();});
  document.addEventListener('keydown',function(event){
    if(event.key==='ArrowRight'||event.key==='PageDown'||event.key===' '){event.preventDefault();void goToSlide(current+1,true);}
    else if(event.key==='ArrowLeft'||event.key==='PageUp'){event.preventDefault();void goToSlide(current-1,true);}
    else if(event.key==='Home'){event.preventDefault();void goToSlide(0,true);}
    else if(event.key==='End'){event.preventDefault();void goToSlide(slides.length-1,true);}
  });
  var touchX=null;
  stage.addEventListener('touchstart',function(event){touchX=event.changedTouches[0]?.clientX??null;},{passive:true});
  stage.addEventListener('touchend',function(event){if(touchX===null)return;var dx=(event.changedTouches[0]?.clientX??touchX)-touchX;if(Math.abs(dx)>48)void goToSlide(current+(dx<0?1:-1),true);touchX=null;},{passive:true});

  window.__vespSetSlide=setSlide;
  window.__vespGoToSlide=goToSlide;
  window.__vespSeek=seek;
  window.__vespPause=function(value){paused=Boolean(value);};
  window.__vespState=function(){return {current:current,slides:slides.length,animating:animating,reduced:reduced.matches,duration:slideDatum(current).duration};};
  setSlide(0);
  document.documentElement.dataset.vespReady='true';
  document.fonts?.ready?.then(function(){document.documentElement.dataset.vespFontsReady='true';});
})();
`

async function embeddedFontCss(): Promise<string> {
  return interFontFace()
}

export async function renderDeckHtml(deck: DeckDefinition, options: BrowserRenderOptions = {}): Promise<string> {
  const directory = options.directory ?? process.cwd()
  const prepared = await inlineImageSources(deck, directory)
  const fontCss = await embeddedFontCss()
  const slides = prepared.slides.map((slide, index) => {
    const background = cssColor(slide.backgroundColor, prepared, 'dominant')
    const content = `<div class="world">${slide.elements
      .map((element) => renderElement(element, prepared))
      .join('\n')}</div>`
    const active = index === 0 ? ' active' : ''
    const transition = isSlideTransition(slide.transition) ? slide.transition : index === 0 ? 'none' : 'fade'
    const duration = resolvedDuration(slide.duration)
    return `<section class="slide${active}" data-slide="${index + 1}" data-title="${escapeHtml(slide.title)}" data-transition="${escapeHtml(transition)}" data-duration="${duration}" aria-label="${escapeHtml(slide.title)}" aria-hidden="${index === 0 ? 'false' : 'true'}" style="background:${escapeHtml(background)}">${content}</section>`
  }).join('\n')
  const motion = JSON.stringify(motionData(prepared)).replace(/</g, '\\u003c')
  const chrome = options.showChrome === false ? '' : `
    <nav class="chrome" aria-label="Presentation controls">
      <button type="button" data-action="previous" aria-label="Previous slide" title="Previous slide">‹</button>
      <span class="count" id="slide-count" aria-live="polite"></span>
      <button type="button" data-action="next" aria-label="Next slide" title="Next slide">›</button>
      <span class="progress" aria-hidden="true"><span></span></span>
      <span class="hint">← →</span>
      <button type="button" data-action="fullscreen" aria-label="Toggle fullscreen" title="Fullscreen">⛶</button>
    </nav>`
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="dark light">
  <meta name="description" content="Deterministic Vesp presentation preview">
  <title>${escapeHtml(deck.title)} · Vesp</title>
  <style>${fontCss}${BASE_CSS}</style>
</head>
<body>
  <main id="viewport" aria-label="${escapeHtml(deck.title)}">
    <div id="stage" role="region" aria-label="Presentation stage">${slides}</div>
  </main>
  ${chrome}
  <script id="vesp-motion-data" type="application/json">${motion}</script>
  <script>${CLIENT_SCRIPT}</script>
</body>
</html>`
}

export function fontAssetLocation(): string {
  return fileURLToPath(import.meta.url)
}
