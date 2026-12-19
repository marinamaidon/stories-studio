import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Canvas from './editor/Canvas'
import { createEmptyStoryDocument, createId, FRAME_BACKGROUND } from './editor/model'
import { getPhotoAssetUrl, registerPhotoAsset, restorePhotoAssets, waitForPhotoAssets } from './editor/photoAssets'
import { clearDraft, clearLegacyProjectsOnce, deleteProject, listProjects, loadDraft, loadProject, saveDraft, saveProject as persistProject } from './editor/projectStorage'
import type { CanvasCell, CanvasFormat, CanvasSettings, PhotoFilterSettings, PhotoLayer, StoryDocument, TextLayer } from './editor/model'
import './App.css'

const tools = ['Макеты', 'Фото', 'Текст', 'Слои', 'Фильтры']

type EditorIconName = 'layout' | 'image' | 'type' | 'layers' | 'palette' | 'plus' | 'eye' | 'eye-off' | 'chevron-up' | 'chevron-down' | 'lock' | 'unlock' | 'trash' | 'rotate-cw' | 'download'

function EditorIcon({ name, size = 20 }: { name: EditorIconName; size?: number }) {
  const paths: Record<EditorIconName, React.ReactNode> = {
    layout: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    type: <><path d="M4 7V4h16v3M12 4v16M8 20h8" /></>,
    layers: <><path d="m12 2 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 17l9 5 9-5" /></>,
    palette: <><path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.8 1.8 0 0 1 1.4-3h1.4A3.5 3.5 0 0 0 21 11.2C21 6.7 17 3 12 3Z" /><path d="M7.5 10h.01M10 6.8h.01M15 7.5h.01M17.5 10.5h.01" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    'eye-off': <><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a15.7 15.7 0 0 1-3.1 3.9M6.2 6.2C3.5 8 2 12 2 12s3.5 7 10 7c1.2 0 2.3-.2 3.3-.6" /></>,
    'chevron-up': <path d="m6 14 6-6 6 6" />,
    'chevron-down': <path d="m6 10 6 6 6-6" />,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>,
    unlock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 7.5-2" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" /><path d="M10 11v5m4-5v5" /></>,
    'rotate-cw': <><path d="M20 7v5h-5" /><path d="M20 12a8 8 0 1 1-2.34-5.66L20 9" /></>,
    download: <><path d="M12 3v12m0 0 5-5m-5 5-5-5" /><path d="M5 17v4h14v-4" /></>,
  }
  return <svg className="editor-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

const DEFAULT_PHOTO_FILTERS: PhotoFilterSettings = { brightness: 100, contrast: 100, saturation: 100, temperature: 0, sepia: 0, grayscale: 0, exposure: 0, hue: 0, highlights: 0, shadows: 0, clarity: 0, fade: 0, blur: 0, invert: 0, opacity: 100 }

const PHOTO_FILTER_PRESETS: Record<string, Partial<PhotoFilterSettings>> = {
  original: DEFAULT_PHOTO_FILTERS,
  soft: { brightness: 104, contrast: 96, saturation: 86, temperature: 12, sepia: 5, grayscale: 0, exposure: 2, hue: 0, highlights: -8, shadows: 12, clarity: -8, fade: 8, blur: 0 },
  warm: { brightness: 104, contrast: 102, saturation: 108, temperature: 42, sepia: 12, grayscale: 0, exposure: 3, hue: -4, highlights: 4, shadows: 5, clarity: 4, fade: 0, blur: 0 },
  cool: { brightness: 102, contrast: 104, saturation: 96, temperature: -35, sepia: 0, grayscale: 0, exposure: 1, hue: 8, highlights: 0, shadows: 4, clarity: 5, fade: 0, blur: 0 },
  vintage: { brightness: 105, contrast: 90, saturation: 72, temperature: 55, sepia: 28, grayscale: 0, exposure: 3, hue: -8, highlights: -12, shadows: 14, clarity: -10, fade: 28, blur: 0 },
  film: { brightness: 101, contrast: 108, saturation: 88, temperature: 18, sepia: 8, grayscale: 0, exposure: 0, hue: -3, highlights: -14, shadows: 10, clarity: 12, fade: 12, blur: 0 },
  pastel: { brightness: 108, contrast: 88, saturation: 82, temperature: 15, sepia: 4, grayscale: 0, exposure: 5, hue: 0, highlights: -10, shadows: 18, clarity: -12, fade: 18, blur: 0 },
  matte: { brightness: 104, contrast: 86, saturation: 90, temperature: 8, sepia: 0, grayscale: 0, exposure: 2, hue: 0, highlights: -12, shadows: 20, clarity: -6, fade: 34, blur: 0 },
  cinematic: { brightness: 94, contrast: 124, saturation: 92, temperature: -8, sepia: 0, grayscale: 0, exposure: -5, hue: 4, highlights: -18, shadows: -8, clarity: 18, fade: 0, blur: 0 },
  bw: { brightness: 103, contrast: 112, saturation: 0, temperature: 0, sepia: 0, grayscale: 100, exposure: 2, hue: 0, highlights: -5, shadows: 8, clarity: 10, fade: 0, blur: 0 },
  sepia: { brightness: 102, contrast: 96, saturation: 70, temperature: 30, sepia: 72, grayscale: 0, exposure: 1, hue: 0, highlights: -5, shadows: 10, clarity: -4, fade: 16, blur: 0 },
  vivid: { brightness: 102, contrast: 116, saturation: 138, temperature: 0, sepia: 0, grayscale: 0, exposure: 1, hue: 0, highlights: 0, shadows: 4, clarity: 16, fade: 0, blur: 0 },
  rose: { brightness: 106, contrast: 94, saturation: 92, temperature: 28, sepia: 10, grayscale: 0, exposure: 4, hue: 12, highlights: -12, shadows: 16, clarity: -8, fade: 16, blur: 0, invert: 0, opacity: 100 },
  golden: { brightness: 108, contrast: 102, saturation: 116, temperature: 62, sepia: 22, grayscale: 0, exposure: 8, hue: -8, highlights: 8, shadows: 12, clarity: 8, fade: 0, blur: 0, invert: 0, opacity: 100 },
  frost: { brightness: 108, contrast: 108, saturation: 78, temperature: -72, sepia: 0, grayscale: 0, exposure: 7, hue: 18, highlights: 16, shadows: -8, clarity: 14, fade: 8, blur: 0, invert: 0, opacity: 100 },
  dramatic: { brightness: 88, contrast: 142, saturation: 112, temperature: -12, sepia: 0, grayscale: 0, exposure: -12, hue: -4, highlights: -32, shadows: -18, clarity: 34, fade: 0, blur: 0, invert: 0, opacity: 100 },
  fadedFilm: { brightness: 110, contrast: 82, saturation: 68, temperature: 24, sepia: 12, grayscale: 0, exposure: 8, hue: -6, highlights: -18, shadows: 26, clarity: -14, fade: 48, blur: 0, invert: 0, opacity: 100 },
  night: { brightness: 76, contrast: 128, saturation: 88, temperature: -28, sepia: 0, grayscale: 0, exposure: -22, hue: 14, highlights: -24, shadows: -12, clarity: 22, fade: 0, blur: 0, invert: 0, opacity: 100 },
  negative: { brightness: 100, contrast: 100, saturation: 100, temperature: 0, sepia: 0, grayscale: 0, exposure: 0, hue: 0, highlights: 0, shadows: 0, clarity: 0, fade: 0, blur: 0, invert: 100, opacity: 100 },
}

function photoFilterCss(filters?: PhotoFilterSettings, layoutId?: string) {
  const values = { ...DEFAULT_PHOTO_FILTERS, ...filters }
  const layoutFilters: string[] = []
  if (layoutId === 'polaroid-vintage') layoutFilters.push('saturate(.72) contrast(.90) brightness(1.045) sepia(.14)')
  else if (layoutId === 'polaroid-clean') { /* clean instant print has no extra color treatment */ }
  else if (layoutId?.startsWith('polaroid-')) layoutFilters.push('saturate(.84) contrast(.94) brightness(1.035) sepia(.075)')
  else if (layoutId === 'film-negative') layoutFilters.push('grayscale(.22) contrast(1.12) saturate(.72)')
  else if (layoutId === 'film-frame') layoutFilters.push('saturate(.94) contrast(1.04)')
  else if (layoutId?.startsWith('film-')) layoutFilters.push('sepia(.13) saturate(.86) contrast(1.04) brightness(.98)')
  const warmth = values.temperature
  const exposure = Math.pow(2, values.exposure / 100)
  const tonalLift = (values.shadows * 0.0015) + (values.highlights * 0.0004)
  const contrast = Math.max(0.25, values.contrast / 100 + values.clarity / 200 - values.fade / 250)
  const brightness = Math.max(0.2, values.brightness / 100 * exposure * (1 + tonalLift + values.fade / 500))
  return [...layoutFilters,
    `brightness(${brightness})`,
    `contrast(${contrast})`,
    `saturate(${values.saturation / 100})`,
    `sepia(${Math.min(1, values.sepia / 100 + Math.max(0, warmth) / 100 * .28)})`,
    `grayscale(${values.grayscale / 100})`,
    `invert(${values.invert / 100})`,
    `opacity(${values.opacity / 100})`,
    `hue-rotate(${values.hue + (warmth < 0 ? warmth * .08 : 0)}deg)`,
    ...(values.blur > 0 ? [`blur(${values.blur / 10}px)`] : []),
  ].join(' ')
}

const makeGrid = (count: number, columns: number) => Array.from({ length: count }, (_, i) => ({
  x: (i % columns) / columns,
  y: Math.floor(i / columns) / Math.ceil(count / columns),
  width: 1 / columns,
  height: 1 / Math.ceil(count / columns),
}))
function geometryClipPath(shape?: string) {
  const paths: Record<string, string> = {
    diamond: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)',
    hexagon: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)',
    octagon: 'polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%)',
    trapezoid: 'polygon(18% 0, 82% 0, 100% 100%, 0 100%)',
    capsule: 'inset(32% 0 round 999px)',
    arch: 'inset(0 round 50% 50% 0 0)',
    blob: 'polygon(50% 0%, 72% 5%, 90% 20%, 100% 43%, 94% 67%, 78% 88%, 55% 100%, 32% 94%, 10% 78%, 0% 54%, 8% 30%, 27% 10%)',
    flower: 'polygon(50% 0%, 61% 16%, 76% 7%, 80% 25%, 98% 31%, 84% 47%, 100% 60%, 81% 69%, 87% 90%, 65% 83%, 50% 100%, 39% 82%, 17% 92%, 20% 70%, 0% 59%, 16% 43%, 4% 25%, 27% 20%, 34% 3%)',
  }
  if (shape === 'ellipse') return 'ellipse(50% 50% at 50% 50%)'
  if (shape === 'circle') return 'ellipse(50% 50%)'
  return paths[shape ?? ''] ?? 'none'
}

function traceCellShape(context: CanvasRenderingContext2D, shape: string | undefined, width: number, height: number) {
  context.beginPath()
  if (shape === 'ellipse' || shape === 'circle') {
    context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2)
  } else if (shape === 'diamond') {
    context.moveTo(width / 2, 0); context.lineTo(width, height / 2); context.lineTo(width / 2, height); context.lineTo(0, height / 2); context.closePath()
  } else if (shape === 'hexagon') {
    context.moveTo(width * .25, 0); context.lineTo(width * .75, 0); context.lineTo(width, height / 2); context.lineTo(width * .75, height); context.lineTo(width * .25, height); context.lineTo(0, height / 2); context.closePath()
  } else if (shape === 'octagon') {
    context.moveTo(width * .3, 0); context.lineTo(width * .7, 0); context.lineTo(width, height * .3); context.lineTo(width, height * .7); context.lineTo(width * .7, height); context.lineTo(width * .3, height); context.lineTo(0, height * .7); context.lineTo(0, height * .3); context.closePath()
  } else if (shape === 'trapezoid') {
    context.moveTo(width * .18, 0); context.lineTo(width * .82, 0); context.lineTo(width, height); context.lineTo(0, height); context.closePath()
  } else if (shape === 'arch') {
    context.moveTo(0, height); context.lineTo(0, height * .42); context.ellipse(width / 2, height * .42, width / 2, height * .42, 0, Math.PI, 0, true); context.lineTo(width, height); context.closePath()
  } else if (shape === 'capsule') {
    const capsuleHeight = height * 0.36
    context.roundRect(0, (height - capsuleHeight) / 2, width, capsuleHeight, capsuleHeight / 2)
  } else if (shape === 'blob' || shape === 'flower') {
    const points = shape === 'flower' ? 12 : 10
    const radius = Math.min(width, height) * (shape === 'flower' ? .48 : .46)
    for (let i = 0; i <= points * 4; i++) {
      const angle = -Math.PI / 2 + i / (points * 4) * Math.PI * 2
      const wave = shape === 'flower' ? (i % 4 < 2 ? 1 : .78) : 1 + .13 * Math.sin(angle * 3) + .08 * Math.cos(angle * 2)
      const x = width / 2 + Math.cos(angle) * radius * wave
      const y = height / 2 + Math.sin(angle) * radius * wave
      if (i === 0) context.moveTo(x, y); else context.lineTo(x, y)
    }
    context.closePath()
  } else {
    context.roundRect(0, 0, width, height, 0)
  }
}

function colorWithOpacity(color: string, opacity: number) {
  const match = /^#([0-9a-f]{6})$/i.exec(color)
  if (!match) return color
  const value = Number.parseInt(match[1], 16)
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${Math.max(0, Math.min(1, opacity))})`
}

function isOverlapLayout(layoutId?: string) {
  return Boolean(layoutId && (layoutId.startsWith('overlap-') || layoutId === 'three-overlap'))
}

type PhotoLayoutOption = { id: string; name: string; cells: Array<{ x: number; y: number; width: number; height: number; shape?: string }> }

function photoLayouts(count: number): PhotoLayoutOption[] {
  const feature = (small: number) => [
    { x: 0, y: 0, width: 2 / 3, height: 2 / 3 },
    { x: 2 / 3, y: 0, width: 1 / 3, height: 1 / 3 },
    ...(small >= 4 ? [{ x: 2 / 3, y: 1 / 3, width: 1 / 3, height: 1 / 3 }] : []),
    { x: 0, y: 2 / 3, width: 1 / 3, height: 1 / 3 },
    { x: 1 / 3, y: 2 / 3, width: 2 / 3, height: 1 / 3 },
  ]
  if (count === 1) return [
    { id: 'full', name: 'На весь холст', cells: [{ x: 0, y: 0, width: 1, height: 1 }] },
    { id: 'single-card', name: 'Фото-карточка', cells: [{ x: 0.12, y: 0.12, width: 0.76, height: 0.76 }] },
    { id: 'single-offset', name: 'Со смещением', cells: [{ x: 0.18, y: 0.08, width: 0.72, height: 0.84 }] },
    { id: 'single-portrait', name: 'Вертикальный', cells: [{ x: 0.2, y: 0, width: 0.6, height: 1 }] },
    { id: 'single-landscape', name: 'Горизонтальный', cells: [{ x: 0, y: 0.2, width: 1, height: 0.6 }] },
    { id: 'single-left', name: 'Слева', cells: [{ x: 0.04, y: 0.08, width: 0.78, height: 0.84 }] },
    { id: 'single-right', name: 'Справа', cells: [{ x: 0.18, y: 0.08, width: 0.78, height: 0.84 }] },
    { id: 'single-editorial', name: 'Редакционный', cells: [{ x: 0.08, y: 0.16, width: 0.84, height: 0.68 }] },
    { id: 'geo-circle', name: 'Круг', cells: [{ x: 0.16, y: 0.16, width: 0.68, height: 0.68, shape: 'circle' }] },
    { id: 'geo-oval', name: 'Овал', cells: [{ x: 0.12, y: 0.2, width: 0.76, height: 0.6, shape: 'ellipse' }] },
    { id: 'geo-arch', name: 'Арка', cells: [{ x: 0.14, y: 0.08, width: 0.72, height: 0.84, shape: 'arch' }] },
    { id: 'geo-diamond', name: 'Ромб', cells: [{ x: 0.12, y: 0.12, width: 0.76, height: 0.76, shape: 'diamond' }] },
    { id: 'geo-hexagon', name: 'Шестиугольник', cells: [{ x: 0.12, y: 0.18, width: 0.76, height: 0.64, shape: 'hexagon' }] },
    { id: 'geo-octagon', name: 'Восьмиугольник', cells: [{ x: 0.12, y: 0.18, width: 0.76, height: 0.64, shape: 'octagon' }] },
    { id: 'geo-blob', name: 'Органическая', cells: [{ x: 0.12, y: 0.14, width: 0.76, height: 0.72, shape: 'blob' }] },
    { id: 'geo-flower', name: 'Цветок', cells: [{ x: 0.14, y: 0.16, width: 0.72, height: 0.68, shape: 'flower' }] },
    { id: 'geo-trapezoid', name: 'Трапеция', cells: [{ x: 0.12, y: 0.16, width: 0.76, height: 0.68, shape: 'trapezoid' }] },
    { id: 'geo-capsule', name: 'Капсула', cells: [{ x: 0.08, y: 0.32, width: 0.84, height: 0.36, shape: 'capsule' }] },
  ]
  if (count === 2) return [
    { id: 'columns', name: 'Две колонки', cells: makeGrid(2, 2) },
    { id: 'rows', name: 'Два ряда', cells: makeGrid(2, 1) },
    { id: 'feature', name: 'Большое + малое', cells: [{ x: 0, y: 0, width: 0.65, height: 1 }, { x: 0.65, y: 0.25, width: 0.35, height: 0.5 }] },
    { id: 'columns-asymmetric', name: 'Узкая + широкая', cells: [{ x: 0, y: 0, width: 0.36, height: 1 }, { x: 0.36, y: 0, width: 0.64, height: 1 }] },
    { id: 'rows-asymmetric', name: 'Широкая + узкая', cells: [{ x: 0, y: 0, width: 1, height: 0.64 }, { x: 0, y: 0.64, width: 1, height: 0.36 }] },
    { id: 'overlap-diagonal', name: 'Наложение', cells: [{ x: 0.04, y: 0.08, width: 0.72, height: 0.72 }, { x: 0.28, y: 0.30, width: 0.68, height: 0.62 }] },
    { id: 'overlap-vertical', name: 'Слои по диагонали', cells: [{ x: 0.12, y: 0.04, width: 0.76, height: 0.62 }, { x: 0.22, y: 0.36, width: 0.70, height: 0.58 }] },
    { id: 'overlap-side', name: 'Смещение', cells: [{ x: 0.03, y: 0.18, width: 0.68, height: 0.68 }, { x: 0.34, y: 0.08, width: 0.62, height: 0.76 }] },
  ]
  if (count === 3) return [
    { id: 'columns', name: 'Три колонки', cells: makeGrid(3, 3) },
    { id: 'rows', name: 'Три ряда', cells: makeGrid(3, 1) },
    { id: 'top-feature', name: 'Большое сверху', cells: [{ x: 0, y: 0, width: 1, height: 0.62 }, { x: 0, y: 0.62, width: 0.5, height: 0.38 }, { x: 0.5, y: 0.62, width: 0.5, height: 0.38 }] },
    { id: 'bottom-feature', name: 'Большое снизу', cells: [{ x: 0, y: 0, width: 0.5, height: 0.38 }, { x: 0.5, y: 0, width: 0.5, height: 0.38 }, { x: 0, y: 0.38, width: 1, height: 0.62 }] },
    { id: 'left-feature', name: 'Большое слева', cells: [{ x: 0, y: 0, width: 0.62, height: 1 }, { x: 0.62, y: 0, width: 0.38, height: 0.5 }, { x: 0.62, y: 0.5, width: 0.38, height: 0.5 }] },
    { id: 'right-feature', name: 'Большое справа', cells: [{ x: 0, y: 0, width: 0.38, height: 0.5 }, { x: 0, y: 0.5, width: 0.38, height: 0.5 }, { x: 0.38, y: 0, width: 0.62, height: 1 }] },
    { id: 'overlap-three-center', name: 'Центр + два акцента', cells: [{ x: 0.18, y: 0.12, width: 0.64, height: 0.76 }, { x: 0.02, y: 0.52, width: 0.42, height: 0.42 }, { x: 0.56, y: 0.06, width: 0.42, height: 0.42 }] },
    { id: 'three-overlap', name: 'Три слоя', cells: [{ x: 0.02, y: 0.08, width: 0.62, height: 0.68 }, { x: 0.36, y: 0.04, width: 0.62, height: 0.68 }, { x: 0.2, y: 0.34, width: 0.62, height: 0.62 }] },
  ]
  if (count === 4) return [
    { id: 'grid', name: 'Сетка 2 × 2', cells: makeGrid(4, 2) },
    { id: 'feature', name: 'Большое + три', cells: feature(3) },
    { id: 'columns', name: 'Четыре колонки', cells: makeGrid(4, 4) },
    { id: 'rows', name: 'Четыре ряда', cells: makeGrid(4, 1) },
    { id: 'top-feature', name: 'Большое сверху', cells: [{ x: 0, y: 0, width: 1, height: 0.58 }, { x: 0, y: 0.58, width: 1/3, height: 0.42 }, { x: 1/3, y: 0.58, width: 1/3, height: 0.42 }, { x: 2/3, y: 0.58, width: 1/3, height: 0.42 }] },
    { id: 'bottom-feature', name: 'Большое снизу', cells: [{ x: 0, y: 0, width: 1/3, height: 0.42 }, { x: 1/3, y: 0, width: 1/3, height: 0.42 }, { x: 2/3, y: 0, width: 1/3, height: 0.42 }, { x: 0, y: 0.42, width: 1, height: 0.58 }] },
    { id: 'left-feature', name: 'Большое слева', cells: [{ x: 0, y: 0, width: 0.58, height: 1 }, { x: 0.58, y: 0, width: 0.42, height: 1/3 }, { x: 0.58, y: 1/3, width: 0.42, height: 1/3 }, { x: 0.58, y: 2/3, width: 0.42, height: 1/3 }] },
    { id: 'right-feature', name: 'Большое справа', cells: [{ x: 0, y: 0, width: 0.42, height: 1/3 }, { x: 0, y: 1/3, width: 0.42, height: 1/3 }, { x: 0, y: 2/3, width: 0.42, height: 1/3 }, { x: 0.42, y: 0, width: 0.58, height: 1 }] },
  ]
  if (count === 5) return [
    { id: 'grid', name: 'Пять ячеек', cells: [{ x: 0, y: 0, width: 0.5, height: 0.5 }, { x: 0.5, y: 0, width: 0.5, height: 0.5 }, { x: 0, y: 0.5, width: 1/3, height: 0.5 }, { x: 1/3, y: 0.5, width: 1/3, height: 0.5 }, { x: 2/3, y: 0.5, width: 1/3, height: 0.5 }] },
    { id: 'feature', name: 'Большое + четыре', cells: feature(4) },
    { id: 'rows', name: 'Пять рядов', cells: makeGrid(5, 1) },
    { id: 'columns', name: 'Пять колонок', cells: makeGrid(5, 5) },
    { id: 'top-feature', name: 'Большое сверху', cells: [{ x: 0, y: 0, width: 1, height: 0.56 }, ...makeGrid(4, 4).map((cell) => ({ ...cell, y: 0.56 + cell.y * 0.44, height: cell.height * 0.44 }))] },
    { id: 'bottom-feature', name: 'Большое снизу', cells: [...makeGrid(4, 4).map((cell) => ({ ...cell, height: cell.height * 0.44 })), { x: 0, y: 0.44, width: 1, height: 0.56 }] },
    { id: 'left-feature', name: 'Большое слева', cells: [{ x: 0, y: 0, width: 0.56, height: 1 }, ...Array.from({ length: 4 }, (_, i) => ({ x: 0.56, y: i/4, width: 0.44, height: 0.25 }))] },
    { id: 'right-feature', name: 'Большое справа', cells: [...Array.from({ length: 4 }, (_, i) => ({ x: 0, y: i/4, width: 0.44, height: 0.25 })), { x: 0.44, y: 0, width: 0.56, height: 1 }] },
  ]
  return [
    { id: 'grid', name: 'Сетка 3 × 2', cells: makeGrid(6, 3) },
    { id: 'feature', name: 'Большое + пять', cells: [{ x: 0, y: 0, width: 2/3, height: 2/3 }, { x: 2/3, y: 0, width: 1/3, height: 1/3 }, { x: 2/3, y: 1/3, width: 1/3, height: 1/3 }, { x: 0, y: 2/3, width: 1/3, height: 1/3 }, { x: 1/3, y: 2/3, width: 1/3, height: 1/3 }, { x: 2/3, y: 2/3, width: 1/3, height: 1/3 }] },
    { id: 'rows', name: 'Шесть рядов', cells: makeGrid(6, 1) },
    { id: 'columns', name: 'Шесть колонок', cells: makeGrid(6, 6) },
    { id: 'grid-2x3', name: 'Сетка 2 × 3', cells: makeGrid(6, 2) },
    { id: 'top-feature', name: 'Большое сверху', cells: [{ x: 0, y: 0, width: 1, height: 0.52 }, ...makeGrid(5, 5).map((cell) => ({ ...cell, y: 0.52 + cell.y * 0.48, height: cell.height * 0.48 }))] },
    { id: 'bottom-feature', name: 'Большое снизу', cells: [...makeGrid(5, 5).map((cell) => ({ ...cell, height: cell.height * 0.48 })), { x: 0, y: 0.48, width: 1, height: 0.52 }] },
    { id: 'left-feature', name: 'Большое слева', cells: [{ x: 0, y: 0, width: 0.52, height: 1 }, ...Array.from({ length: 5 }, (_, i) => ({ x: 0.52, y: i/5, width: 0.48, height: 0.2 }))] },
    { id: 'right-feature', name: 'Большое справа', cells: [...Array.from({ length: 5 }, (_, i) => ({ x: 0, y: i/5, width: 0.48, height: 0.2 })), { x: 0.48, y: 0, width: 0.52, height: 1 }] },
  ]
}


function filmLayoutOptions(count: number, canvasWidth = 9, canvasHeight = 16): PhotoLayoutOption[] {
  const classic = Array.from({ length: count }, (_, index) => ({
    x: 0.12, y: 0.025 + index * (0.95 / count), width: 0.76, height: 0.9 / count,
  }))
  const stack = Array.from({ length: count }, (_, index) => ({
    x: 0.13 + index * 0.035, y: 0.20 + index * 0.045,
    width: 0.70, height: 0.48,
  }))
  const horizontal = Array.from({ length: count }, (_, index) => ({
    x: 0.04 + index * (0.92 / count), y: 0.43,
    width: 0.92 / count, height: 0.14,
  }))
  const vertical = Array.from({ length: count }, (_, index) => ({
    x: 0.23, y: 0.07 + index * (0.84 / count),
    width: 0.54, height: 0.11,
  }))
  if (count === 1) {
    // Instant-print card proportions are calculated in physical canvas units,
    // not normalized coordinates, so the card keeps its recognizable shape
    // on portrait, square and landscape canvases.
    // Classic Polaroid 600 / i-Type outer format: 88 × 107 mm.
    // Keep that physical ratio on every canvas shape and size each variant
    // inside its own maximum bounds.
    const outerRatio = 88 / 107
    const card = (maxWidth = 0.72, maxHeight = 0.82) => {
      const width = Math.min(maxWidth, maxHeight * outerRatio / (canvasWidth / canvasHeight))
      const height = width * (canvasWidth / canvasHeight) / outerRatio
      return { x: (1 - width) / 2, y: (1 - height) / 2, width, height }
    }
    return [
      { id: 'polaroid-classic', name: 'Классический Polaroid', cells: [card()] },
      { id: 'polaroid-tilt', name: 'Polaroid с наклоном', cells: [card()] },
      { id: 'polaroid-vintage', name: 'Винтажный отпечаток', cells: [card(0.76, 0.84)] },
      { id: 'polaroid-clean', name: 'Чистый отпечаток', cells: [card(0.68, 0.80)] },
      { id: 'film-frame', name: 'Кадр плёнки', cells: [{ x: 0.10, y: 0.24, width: 0.80, height: 0.52 }] },
      { id: 'film-negative', name: 'Негатив', cells: [{ x: 0.10, y: 0.25, width: 0.80, height: 0.50 }] },
    ]
  }
  return [
    { id: 'polaroid-classic', name: 'Полароид классический', cells: classic },
    { id: 'polaroid-grid', name: 'Стопка полароидов', cells: stack },
    { id: 'film-horizontal', name: 'Плёнка горизонтальная', cells: horizontal },
    { id: 'film-vertical', name: 'Плёнка вертикальная', cells: vertical },
  ]
}

type GridBoundary = {
  id: string
  axis: 'vertical' | 'horizontal'
  position: number
  start: number
  end: number
  first: CanvasCell
  second: CanvasCell
}

function getGridBoundaries(cells: CanvasCell[]): GridBoundary[] {
  const boundaries: GridBoundary[] = []
  for (let i = 0; i < cells.length; i += 1) {
    for (let j = i + 1; j < cells.length; j += 1) {
      const a = cells[i]
      const b = cells[j]
      const aRight = a.x + a.width
      const bRight = b.x + b.width
      const aBottom = a.y + a.height
      const bBottom = b.y + b.height
      const verticalOverlap = Math.min(aBottom, bBottom) - Math.max(a.y, b.y)
      const horizontalOverlap = Math.min(aRight, bRight) - Math.max(a.x, b.x)
      const verticalGap = b.x - aRight
      const reverseVerticalGap = a.x - bRight
      const horizontalGap = b.y - aBottom
      const reverseHorizontalGap = a.y - bBottom

      if (verticalOverlap > 0.08 && verticalGap >= -0.002 && verticalGap <= 0.06) {
        boundaries.push({ id: a.id + '-' + b.id + '-v', axis: 'vertical', position: (aRight + b.x) / 2, start: Math.max(a.y, b.y), end: Math.min(aBottom, bBottom), first: a, second: b })
      } else if (verticalOverlap > 0.08 && reverseVerticalGap >= -0.002 && reverseVerticalGap <= 0.06) {
        boundaries.push({ id: b.id + '-' + a.id + '-v', axis: 'vertical', position: (bRight + a.x) / 2, start: Math.max(a.y, b.y), end: Math.min(aBottom, bBottom), first: b, second: a })
      } else if (horizontalOverlap > 0.08 && horizontalGap >= -0.002 && horizontalGap <= 0.06) {
        boundaries.push({ id: a.id + '-' + b.id + '-h', axis: 'horizontal', position: (aBottom + b.y) / 2, start: Math.max(a.x, b.x), end: Math.min(aRight, bRight), first: a, second: b })
      } else if (horizontalOverlap > 0.08 && reverseHorizontalGap >= -0.002 && reverseHorizontalGap <= 0.06) {
        boundaries.push({ id: b.id + '-' + a.id + '-h', axis: 'horizontal', position: (bBottom + a.y) / 2, start: Math.max(a.x, b.x), end: Math.min(aRight, bRight), first: b, second: a })
      }
    }
  }
  const mergedBoundaries: GridBoundary[] = []
  for (const boundary of boundaries) {
    const existing = mergedBoundaries.find((item) =>
      item.axis === boundary.axis &&
      Math.abs(item.position - boundary.position) < 0.002 &&
      boundary.start <= item.end + 0.06 &&
      boundary.end >= item.start - 0.06
    )
    if (existing) {
      existing.start = Math.min(existing.start, boundary.start)
      existing.end = Math.max(existing.end, boundary.end)
    } else {
      mergedBoundaries.push({ ...boundary })
    }
  }
  return mergedBoundaries
}

function formatProjectDate(value?: string) {
  if (!value) return 'Дата не указана'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Дата не указана' : date.toLocaleString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

const storyCanvas: CanvasSettings = {
  format: 'story',
  width: 1080,
  height: 1920,
  background: FRAME_BACKGROUND,
}

export default function App() {
  const fileInput = useRef<HTMLInputElement>(null)
  const draftSessionRef = useRef(0)
  const freshProjectStartedRef = useRef(false)
  const lastSavedStoryUpdatedAtRef = useRef<string | null>(null)
  const [editorOpen, setEditorOpen] = useState(() => window.location.pathname === '/create' || window.location.pathname === '/create/')
  const [installHint, setInstallHint] = useState<string | null>(null)
  const [isSafariInstallHint, setIsSafariInstallHint] = useState(false)
  const [installHintDismissed, setInstallHintDismissed] = useState(false)
  const [installHintExiting, setInstallHintExiting] = useState(false)
  useEffect(() => {
    const userAgent = navigator.userAgent
    const isMobile = window.matchMedia('(max-width: 700px)').matches
    const isIOS = /iPhone|iPad|iPod/.test(userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const isAndroid = /Android/.test(userAgent)
    const isChromeAndroid = isAndroid && /Chrome\//.test(userAgent) && !/(EdgA|OPR|SamsungBrowser|Firefox)/.test(userAgent)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    if (!isMobile || isStandalone) return
    if (isIOS) {
      setIsSafariInstallHint(/Safari/.test(userAgent) && !/(CriOS|FxiOS|EdgiOS|OPiOS)/.test(userAgent))
      setInstallHint('Открой меню «Поделиться» и выбери «На экран Домой», затем нажми «Добавить».')
    } else if (isChromeAndroid) {
      setInstallHint('Открой меню браузера ⋮ и выбери «Установить приложение» или «Добавить на главный экран».')
    } else if (isAndroid) {
      setInstallHint('Открой меню браузера и найди пункт «Установить приложение» или «Добавить на главный экран».')
    } else {
      setInstallHint('Открой меню браузера и выбери пункт «Добавить на главный экран» или «Установить приложение», если он доступен.')
    }
  }, [])
  useEffect(() => {
    const handlePopState = () => {
      if (window.location.pathname.replace(/\/$/, '') === '/create') {
        setEditorOpen(true)
      } else {
        draftSessionRef.current += 1
        void clearDraft().catch((error) => {
          console.error('Не удалось завершить черновик:', error)
          setStorageError('Не удалось очистить черновик при выходе из редактора.')
        })
        setDraftCandidate(null)
        setEditorOpen(false)
      }
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function openEditor() {
    draftSessionRef.current += 1
    if (window.location.pathname.replace(/\/$/, '') !== '/create') {
      window.history.pushState({}, '', '/create')
    }
    setEditorOpen(true)
  }

  function closeEditor() {
    draftSessionRef.current += 1
    if (window.location.pathname.replace(/\/$/, '') === '/create') {
      window.history.pushState({}, '', '/')
    }
    void clearDraft().catch((error) => {
      console.error('Не удалось завершить черновик:', error)
      setStorageError('Не удалось очистить черновик при выходе из редактора.')
    })
    setDraftCandidate(null)
    setEditorOpen(false)
  }

  useEffect(() => {
    if (!editorOpen) return
    const html = document.documentElement
    const body = document.body
    html.classList.add('editor-open')
    body.classList.add('editor-open')
    window.scrollTo(0, 0)
    return () => {
      html.classList.remove('editor-open')
      body.classList.remove('editor-open')
    }
  }, [editorOpen])
  const [story, setStory] = useState<StoryDocument>(() => createEmptyStoryDocument())
  const [draftCandidate, setDraftCandidate] = useState<StoryDocument | null>(null)
  const [savedProjects, setSavedProjects] = useState<StoryDocument[]>([])
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [deleteProjectDialogOpen, setDeleteProjectDialogOpen] = useState(false)
  const [projectName, setProjectName] = useState('')
  const [savingProject, setSavingProject] = useState(false)
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [storageReady, setStorageReady] = useState(false)
  useEffect(() => {
    if (!savedNotice) return
    const timeout = window.setTimeout(() => setSavedNotice(null), 2600)
    return () => window.clearTimeout(timeout)
  }, [savedNotice])
  const [storageError, setStorageError] = useState<string | null>(null)
  const [activeTool, setActiveTool] = useState('Макеты')
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false)
  const toolPanelRef = useRef<HTMLDivElement>(null)
  const [panelScroll, setPanelScroll] = useState({ hasOverflow: false, hasMore: false, thumbTop: 0, thumbHeight: 100 })
  useEffect(() => {
    const panel = toolPanelRef.current
    if (!panel || !mobilePanelOpen || !window.matchMedia('(max-width: 700px)').matches) {
      setPanelScroll({ hasOverflow: false, hasMore: false, thumbTop: 0, thumbHeight: 100 })
      return
    }
    const measure = () => {
      const maxScroll = Math.max(0, panel.scrollHeight - panel.clientHeight)
      const hasOverflow = maxScroll > 2
      const thumbHeight = hasOverflow ? Math.max(12, (panel.clientHeight / panel.scrollHeight) * 100) : 100
      const thumbTop = hasOverflow ? (panel.scrollTop / maxScroll) * (100 - thumbHeight) : 0
      setPanelScroll({
        hasOverflow,
        hasMore: hasOverflow && panel.scrollTop + panel.clientHeight < panel.scrollHeight - 3,
        thumbTop,
        thumbHeight,
      })
    }
    measure()
    panel.addEventListener('scroll', measure, { passive: true })
    const observer = new ResizeObserver(measure)
    observer.observe(panel)
    if (panel.firstElementChild) observer.observe(panel.firstElementChild)
    const mutationObserver = new MutationObserver(measure)
    mutationObserver.observe(panel, { childList: true, subtree: true, characterData: true })
    window.addEventListener('resize', measure)
    return () => {
      panel.removeEventListener('scroll', measure)
      observer.disconnect()
      mutationObserver.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [mobilePanelOpen, activeTool, story.layers.length, story.cells?.length])
  const gridDragState = useRef<{ boundary: GridBoundary; firstIds: string[]; secondIds: string[]; pointerX: number; pointerY: number; canvasWidth: number; canvasHeight: number } | null>(null)
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null)
  const [applyFiltersToAll, setApplyFiltersToAll] = useState(true)
  const [selectedFilterPreset, setSelectedFilterPreset] = useState('original')
  const selectedPhotoLayer = story.layers.find((layer): layer is PhotoLayer => layer.id === selectedLayerId && layer.type === 'photo')
  const photoLayers = story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo')
  const activePhotoFilters = { ...DEFAULT_PHOTO_FILTERS, ...(selectedPhotoLayer?.filters ?? photoLayers[0]?.filters) }
  function updatePhotoFilters(patch: Partial<PhotoFilterSettings>, replace = false) {
    const shouldApplyToAll = photoLayers.length <= 1 || applyFiltersToAll
    if (!shouldApplyToAll && !selectedPhotoLayer) return
    setStory((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      layers: current.layers.map((layer) => {
        if (layer.type !== 'photo') return layer
        if (!shouldApplyToAll && layer.id !== selectedPhotoLayer?.id) return layer
        return { ...layer, filters: replace ? { ...DEFAULT_PHOTO_FILTERS, ...patch } : { ...DEFAULT_PHOTO_FILTERS, ...layer.filters, ...patch } }
      }),
    }))
  }
  const selectedTextLayer = story.layers.find((layer): layer is TextLayer => layer.id === selectedLayerId && layer.type === 'text')
  const textInputRef = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (activeTool !== 'Текст' || !selectedTextLayer) return
    const frame = window.requestAnimationFrame(() => {
      textInputRef.current?.focus()
      textInputRef.current?.setSelectionRange(textInputRef.current.value.length, textInputRef.current.value.length)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [selectedLayerId, activeTool])
  useEffect(() => {
    const handleDeleteSelectedText = (event: KeyboardEvent) => {
      if (event.key !== 'Delete' || !selectedTextLayer) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"]'))) return
      event.preventDefault()
      const id = selectedTextLayer.id
      setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.filter((layer) => layer.id !== id) }))
      setSelectedLayerId(null)
    }
    window.addEventListener('keydown', handleDeleteSelectedText)
    return () => window.removeEventListener('keydown', handleDeleteSelectedText)
  }, [selectedTextLayer?.id, setStory])
  const textDragState = useRef<{ layerId: string; mode: 'move' | 'resize'; pointerX: number; pointerY: number; canvasWidth: number; canvasHeight: number; transform: TextLayer['transform']; fontSize: number; baseWidth: number; letterSpacing: number } | null>(null)
  const userSelectedPhotoId = useRef<string | null>(null)
  const [layoutMessage, setLayoutMessage] = useState('Выбери макет для фотографий.')
  const [selectedLayoutId, setSelectedLayoutId] = useState<string | null>(null)
  const [layoutCategory, setLayoutCategory] = useState<'grids' | 'overlap' | 'geometry' | 'decorative'>('grids')
  const [layoutGap, setLayoutGap] = useState(8)
  const [layoutPadding, setLayoutPadding] = useState(16)
  const [layoutRadius, setLayoutRadius] = useState(0)
  const [gridFrameEnabled, setGridFrameEnabled] = useState(false)
  const [gridFrameColor, setGridFrameColor] = useState('#ffffff')

  function currentEditorSettings() {
    return { layoutGap, layoutPadding, layoutRadius, gridFrameEnabled, gridFrameColor, applyFiltersToAll, selectedFilterPreset, selectedLayoutId }
  }

  function restoreEditorSettings(document: StoryDocument) {
    const settings = document.editorSettings
    setLayoutGap(settings?.layoutGap ?? 8)
    setLayoutPadding(settings?.layoutPadding ?? 16)
    setLayoutRadius(settings?.layoutRadius ?? 0)
    setGridFrameEnabled(settings?.gridFrameEnabled ?? (document.cells ?? []).some((cell) => cell.background !== FRAME_BACKGROUND))
    setGridFrameColor(settings?.gridFrameColor ?? document.canvas.background ?? FRAME_BACKGROUND)
    setApplyFiltersToAll(settings?.applyFiltersToAll ?? true)
    setSelectedFilterPreset(settings?.selectedFilterPreset ?? 'original')
    setSelectedLayoutId(settings?.selectedLayoutId ?? document.layoutId ?? null)
  }

  useEffect(() => {
    if (!editorOpen) return
    const settings = currentEditorSettings()
    setStory((current) => {
      const previous = current.editorSettings
      if (previous && Object.keys(settings).every((key) => previous[key as keyof typeof settings] === settings[key as keyof typeof settings])) return current
      return { ...current, updatedAt: new Date().toISOString(), editorSettings: settings }
    })
  }, [editorOpen, layoutGap, layoutPadding, layoutRadius, gridFrameEnabled, gridFrameColor, applyFiltersToAll, selectedFilterPreset, selectedLayoutId])
  const [photoLimitNotice, setPhotoLimitNotice] = useState<{ accepted: number; rejected: number } | null>(null)
  const [pendingPhotoUpload, setPendingPhotoUpload] = useState<{ files: File[]; selectedLayerId: string | null; rejected: number } | null>(null)
  const [pendingPhotoDeleteId, setPendingPhotoDeleteId] = useState<string | null>(null)
  const [photoDimensions, setPhotoDimensions] = useState<Record<string, { width: number; height: number }>>({})
  const photoUploadMode = useRef<'add' | 'replace'>('add')
  const dragState = useRef<{ layerId: string; pointerX: number; pointerY: number; startPanX: number; startPanY: number; maxPanX: number; maxPanY: number; frameWidth: number; frameHeight: number; hasMoved: boolean; mode: 'image' | 'frame'; startFrame: PhotoLayer['transform'] } | null>(null)
  const activePointers = useRef(new Map<number, { x: number; y: number; layerId: string }>())
  const pinchState = useRef<{ layerId: string; pointerIds: [number, number]; startDistance: number; startAngle: number; startZoom: number; startRotation: number } | null>(null)
  const resizeState = useRef<{ layerId: string; corner: 'nw' | 'ne' | 'sw' | 'se'; pointerX: number; pointerY: number; start: PhotoLayer['transform']; startZoom: number; canvasWidth: number; canvasHeight: number } | null>(null)
  const pendingPhotoPatches = useRef(new Map<string, Partial<PhotoLayer>>())
  const photoUpdateFrame = useRef<number | null>(null)
  function flushPhotoLayerPatches() {
    if (photoUpdateFrame.current !== null) {
      window.cancelAnimationFrame(photoUpdateFrame.current)
      photoUpdateFrame.current = null
    }
    const patches = Array.from(pendingPhotoPatches.current.entries())
    pendingPhotoPatches.current.clear()
    if (patches.length === 0) return
    setStory((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      layers: current.layers.map((item) => {
        if (item.type !== 'photo') return item
        const patchForLayer = patches.find(([id]) => id === item.id)?.[1]
        return patchForLayer ? { ...item, ...patchForLayer } : item
      }),
    }))
  }
  function schedulePhotoLayerPatch(layerId: string, patch: Partial<PhotoLayer>) {
    const pending = pendingPhotoPatches.current
    pending.set(layerId, { ...pending.get(layerId), ...patch })
    if (photoUpdateFrame.current !== null) return
    photoUpdateFrame.current = window.requestAnimationFrame(flushPhotoLayerPatches)
  }
  useEffect(() => () => {
    if (photoUpdateFrame.current !== null) window.cancelAnimationFrame(photoUpdateFrame.current)
  }, [])

  useEffect(() => {
    let cancelled = false
    const session = draftSessionRef.current
    Promise.resolve().then(async () => {
      await clearLegacyProjectsOnce()
      return Promise.all([loadDraft(), listProjects()])
    }).then(([draft, projects]) => {
      if (cancelled || session !== draftSessionRef.current) return
      setDraftCandidate(freshProjectStartedRef.current ? null : draft)
      setSavedProjects(projects)
      setStorageReady(true)
    }).catch((error: unknown) => {
      console.error('Не удалось загрузить проекты:', error)
      const reason = error instanceof Error ? error.message : String(error)
      if (!cancelled) {
        setStorageError(`Не удалось открыть локальное хранилище: ${reason}`)
        setStorageReady(true)
      }
    })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!storageReady || draftCandidate || !editorOpen || story.updatedAt === lastSavedStoryUpdatedAtRef.current) return
    const session = draftSessionRef.current
    const timeout = window.setTimeout(async () => {
      try {
        await waitForPhotoAssets()
        if (!editorOpen || session !== draftSessionRef.current) return
        await saveDraft({ ...story, editorSettings: currentEditorSettings() })
      } catch (error) {
        console.error('Не удалось сохранить черновик:', error)
        setStorageError('Не удалось автоматически сохранить изменения.')
      }
    }, 500)
    return () => window.clearTimeout(timeout)
  }, [story, editorOpen, storageReady, draftCandidate])

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    // Загрузка с главной означает создание нового проекта, а не восстановление старого черновика.
    if (!editorOpen && files.length > 0) {
      freshProjectStartedRef.current = true
      setDraftCandidate(null)
      void clearDraft().catch((error) => {
        console.error('Не удалось очистить предыдущий черновик:', error)
        setStorageError('Не удалось завершить предыдущий черновик.')
      })
    }
    const selectedPhoto = story.layers.find((layer): layer is PhotoLayer => layer.id === selectedLayerId && layer.type === 'photo')
    if (photoUploadMode.current === 'replace' && selectedPhoto && files.length === 1) {
      const { id: assetId } = registerPhotoAsset(files[0])
      setStory((current) => ({
        ...current,
        updatedAt: new Date().toISOString(),
        layers: current.layers.map((layer) => layer.id === selectedPhoto.id && layer.type === 'photo'
          ? { ...layer, name: files[0].name, assetId, fit: 'cover', zoom: 1, panX: 0, panY: 0, imageRotation: 0 }
          : layer),
      }))
      setPhotoDimensions((current) => { const next = { ...current }; delete next[selectedPhoto.id]; return next })
      setLayoutMessage('Фотография в выбранной ячейке заменена. Остальные ячейки не изменены.')
      openEditor()
      event.target.value = ''
      photoUploadMode.current = 'add'
      return
    }
    photoUploadMode.current = 'add'
    const hasExistingCells = (story.cells?.length ?? 0) > 0
    const occupiedCellIds = new Set(story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo').map((layer) => layer.cellId).filter(Boolean))
    const freeCells = (story.cells ?? []).filter((cell) => !occupiedCellIds.has(cell.id))
    const currentPhotoCount = story.layers.filter((layer) => layer.type === 'photo').length
    const remainingProjectSlots = Math.max(0, 6 - currentPhotoCount)
    const acceptedProjectFiles = files.slice(0, remainingProjectSlots)
    const rejectedProjectFiles = files.length - acceptedProjectFiles.length
    if (photoUploadMode.current === 'add' && selectedPhoto && acceptedProjectFiles.length === 1 && currentPhotoCount > 0) {
      setPendingPhotoUpload({ files: acceptedProjectFiles, selectedLayerId, rejected: rejectedProjectFiles })
      event.target.value = ''
      return
    }
    if (photoUploadMode.current === 'add' && hasExistingCells && acceptedProjectFiles.length > freeCells.length && acceptedProjectFiles.length > 0) {
      if (selectedPhoto && acceptedProjectFiles.length === 1) {
        setPendingPhotoUpload({ files: acceptedProjectFiles, selectedLayerId, rejected: rejectedProjectFiles })
      } else {
        addPhotosToNewCells(acceptedProjectFiles, rejectedProjectFiles)
      }
      event.target.value = ''
      return
    }
    const availableSlots = hasExistingCells ? Math.min(freeCells.length, remainingProjectSlots) : remainingProjectSlots
    const acceptedFiles = files.slice(0, availableSlots)
    const rejectedCount = files.length - acceptedFiles.length
    if (rejectedCount > 0) setPhotoLimitNotice({ accepted: acceptedFiles.length, rejected: rejectedCount })

    if (acceptedFiles.length > 0) {
      const newLayers: PhotoLayer[] = acceptedFiles.map((file) => {
        const { id: assetId } = registerPhotoAsset(file)
        return {
          id: createId(),
          type: 'photo',
          name: file.name,
          assetId,
          fit: 'cover',
          cropX: 50,
          cropY: 50,
          visible: true,
          locked: false,
          transform: {
            x: 0,
            y: 0,
            width: storyCanvas.width,
            height: storyCanvas.height,
            rotation: 0,
            opacity: 1,
          },
        }
      })

      setStory((current) => {
        const currentPhotos = current.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo')
        const currentFreeCells = (current.cells ?? []).filter((cell) => !currentPhotos.some((photo) => photo.cellId === cell.id))

        // Если макет уже существует, заполняем его пустые ячейки, не меняя их геометрию и оформление.
        if (current.cells?.length) {
          const assignedLayers = newLayers.slice(0, currentFreeCells.length).map((layer, index) => {
            const cell = currentFreeCells[index]
            return {
              ...layer,
              cellId: cell.id,
              fit: 'cover' as const,
              zoom: 1,
              panX: 0,
              panY: 0,
              imageRotation: 0,
              transform: {
                ...layer.transform,
                x: cell.x * current.canvas.width,
                y: cell.y * current.canvas.height,
                width: cell.width * current.canvas.width,
                height: cell.height * current.canvas.height,
              },
            }
          })
          return {
            ...current,
            updatedAt: new Date().toISOString(),
            layers: [...current.layers, ...assignedLayers],
          }
        }

        // Для первой загрузки создаём стартовый макет.
        const layers = [...current.layers, ...newLayers]
        const photos = layers.filter((layer): layer is PhotoLayer => layer.type === 'photo')
        const layout = photoLayouts(photos.length)[0]
        const cells: CanvasCell[] = createSpacedCells(layout, current, layoutGap, layoutPadding, layoutRadius)
        return {
          ...current,
          updatedAt: new Date().toISOString(),
          layoutId: layout.id,
          cells,
          layers: layers.map((layer) => {
            const index = photos.findIndex((photo) => photo.id === layer.id)
            if (index < 0 || layer.type !== 'photo') return layer
            const cell = cells[index]
            return { ...layer, cellId: cell.id, fit: 'cover', zoom: 1, panX: 0, panY: 0, imageRotation: 0, transform: { ...layer.transform, x: cell.x * current.canvas.width, y: cell.y * current.canvas.height, width: cell.width * current.canvas.width, height: cell.height * current.canvas.height } }
          }),
        }
      })
      if (!hasExistingCells) {
        setSelectedLayoutId(photoLayouts(acceptedFiles.length)[0].id)
        setLayoutMessage('Автоматически применён подходящий макет для ' + acceptedFiles.length + ' фото.')
      } else {
        setLayoutMessage('Фотографии добавлены в свободные ячейки. Геометрия макета сохранена.')
      }
      setSelectedLayerId(newLayers[newLayers.length - 1].id)
      openEditor()
      setActiveTool('Макеты')
    }
    event.target.value = ''
  }

  function addPhotosToNewCells(files: File[], rejected = 0) {
      const newPhotos: PhotoLayer[] = files.map((file) => {
        const { id: assetId } = registerPhotoAsset(file)
        return {
          id: createId(), type: 'photo', name: file.name, assetId, fit: 'cover',
          cropX: 50, cropY: 50, visible: true, locked: false,
          transform: { x: 0, y: 0, width: storyCanvas.width, height: storyCanvas.height, rotation: 0, opacity: 1 },
        }
      })
      const photos = [...story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo'), ...newPhotos]
      const layout = photoLayouts(photos.length)[0]
      const cells = createSpacedCells(layout, story, layoutGap, layoutPadding, layoutRadius)
      setStory((current) => ({
        ...current,
        updatedAt: new Date().toISOString(),
        layoutId: layout.id,
        cells,
        layers: [...current.layers.filter((layer) => layer.type !== 'photo'), ...photos.map((photo, index) => {
          const cell = cells[index]
          return {
            ...photo, cellId: cell.id, frameOverride: undefined, fit: 'cover' as const, zoom: 1, panX: 0, panY: 0, imageRotation: 0,
            transform: { ...photo.transform, x: cell.x * current.canvas.width, y: cell.y * current.canvas.height, width: cell.width * current.canvas.width, height: cell.height * current.canvas.height },
          }
        })],
      }))
      setSelectedLayoutId(layout.id)
      setSelectedLayerId(newPhotos[newPhotos.length - 1]?.id ?? null)
      setLayoutMessage('Добавлены новые ячейки. Макет обновлён для ' + photos.length + ' фотографий.')
      setEditorOpen(true)
      setActiveTool('Макеты')
      if (rejected > 0) setPhotoLimitNotice({ accepted: files.length, rejected })
  }

  function resolvePendingPhotoUpload(action: 'replace' | 'add-cell') {
    if (!pendingPhotoUpload) return
    const { files, selectedLayerId: targetLayerId, rejected } = pendingPhotoUpload
    const targetPhoto = story.layers.find((layer): layer is PhotoLayer => layer.id === targetLayerId && layer.type === 'photo')
    if (action === 'replace' && targetPhoto && files.length === 1) {
      const { id: assetId } = registerPhotoAsset(files[0])
      setStory((current) => ({
        ...current,
        updatedAt: new Date().toISOString(),
        layers: current.layers.map((layer) => layer.id === targetPhoto.id && layer.type === 'photo'
          ? { ...layer, name: files[0].name, assetId, fit: 'cover', zoom: 1, panX: 0, panY: 0, imageRotation: 0 }
          : layer),
      }))
      setPhotoDimensions((current) => { const next = { ...current }; delete next[targetPhoto.id]; return next })
      setLayoutMessage('Выбранная фотография заменена.')
      setSelectedLayerId(targetPhoto.id)
    } else if (action === 'add-cell') {
      addPhotosToNewCells(files, rejected)
    }
    setPendingPhotoUpload(null)
    if (rejected > 0) setPhotoLimitNotice({ accepted: files.length, rejected })
    openEditor()
    setActiveTool('Макеты')
  }

  function createSpacedCells(layout: ReturnType<typeof photoLayouts>[number], current: StoryDocument, gap: number, padding: number, radius: number) {
    const isGeometry = layout.id.startsWith('geo-')
    const padX = isGeometry ? 0 : padding / current.canvas.width
    const padY = isGeometry ? 0 : padding / current.canvas.height
    const gapX = isGeometry ? 0 : gap / current.canvas.width
    const gapY = isGeometry ? 0 : gap / current.canvas.height
    return layout.cells.map((cell, index) => {
      const shape = 'shape' in cell ? cell.shape : 'rectangle'
      const circleHeight = current.canvas.width / current.canvas.height
      const geometryBounds = shape === 'circle'
        ? { x: 0, y: (1 - circleHeight) / 2, width: 1, height: circleHeight }
        : shape === 'ellipse'
          ? { x: 0.05, y: 0.31, width: 0.9, height: 0.38 }
          : { x: 0, y: 0, width: 1, height: 1 }
      return {
        id: createId(),
        name: `Ячейка ${index + 1}`,
        x: isGeometry ? geometryBounds.x : padX + cell.x * (1 - 2 * padX) + gapX / 2,
        y: isGeometry ? geometryBounds.y : padY + cell.y * (1 - 2 * padY) + gapY / 2,
        width: isGeometry ? geometryBounds.width : Math.max(0.02, cell.width * (1 - 2 * padX) - gapX),
        height: isGeometry ? geometryBounds.height : Math.max(0.02, cell.height * (1 - 2 * padY) - gapY),
        shape: shape as CanvasCell['shape'],
        cornerRadius: isGeometry ? 0 : radius,
        background: (gridFrameEnabled || (current.cells ?? []).some((existingCell) => existingCell.background !== FRAME_BACKGROUND)) && !isOverlapLayout(layout.id) ? gridFrameColor : FRAME_BACKGROUND,
      }
    })
  }

  function updateLayoutSpacing(gap: number, padding: number, radius: number) {
    setLayoutGap(gap)
    setLayoutPadding(padding)
    setLayoutRadius(radius)
    const photos = story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo')
    const availableLayouts = [...photoLayouts(photos.length), ...filmLayoutOptions(photos.length, story.canvas.width, story.canvas.height)]
    const layout = availableLayouts.find((item) => item.id === selectedLayoutId) ?? photoLayouts(photos.length)[0]
    if (!layout || photos.length === 0) return
    setStory((current) => {
      const cells = createSpacedCells(layout, current, gap, padding, radius)
      return {
        ...current,
        updatedAt: new Date().toISOString(),
        cells,
        layers: current.layers.map((layer) => {
          const index = photos.findIndex((photo) => photo.id === layer.id)
          if (index < 0 || layer.type !== 'photo') return layer
          const cell = cells[index]
          return { ...layer, cellId: cell.id, transform: { ...layer.transform, x: cell.x * current.canvas.width, y: cell.y * current.canvas.height, width: cell.width * current.canvas.width, height: cell.height * current.canvas.height } }
        }),
      }
    })
  }

  function updateGeometryFrame(axis: 'x' | 'y' | 'width' | 'height', value: number) {
    setStory((current) => {
      const photo = current.layers.find((layer): layer is PhotoLayer => layer.type === 'photo' && layer.id === selectedLayerId)
      const cell = photo?.cellId ? current.cells?.find((item) => item.id === photo.cellId) : undefined
      if (!photo || !cell || !current.layoutId?.startsWith('geo-')) return current
      const nextValue = Math.max(0, Math.min(100, value)) / 100
      const nextCell = { ...cell, [axis]: axis === 'x' || axis === 'y' ? nextValue : Math.max(0.2, nextValue) }
      if (cell.shape === 'circle' && (axis === 'width' || axis === 'height')) {
        const ratio = current.canvas.width / current.canvas.height
        const centerX = cell.x + cell.width / 2
        const centerY = cell.y + cell.height / 2
        if (axis === 'width') nextCell.height = nextCell.width * ratio
        else nextCell.width = nextCell.height / ratio
        nextCell.x = centerX - nextCell.width / 2
        nextCell.y = centerY - nextCell.height / 2
      }
      nextCell.x = Math.min(1 - nextCell.width, Math.max(0, nextCell.x))
      nextCell.y = Math.min(1 - nextCell.height, Math.max(0, nextCell.y))
      return {
        ...current,
        updatedAt: new Date().toISOString(),
        cells: current.cells?.map((item) => item.id === cell.id ? nextCell : item),
        layers: current.layers.map((item) => item.id === photo.id && item.type === 'photo'
          ? { ...item, frameOverride: undefined, transform: { ...item.transform, x: nextCell.x * current.canvas.width, y: nextCell.y * current.canvas.height, width: nextCell.width * current.canvas.width, height: nextCell.height * current.canvas.height } }
          : item),
      }
    })
  }

  function changeCanvasFormat(format: CanvasFormat) {
    const dimensions: Record<CanvasFormat, { width: number; height: number }> = {
      story: { width: 1080, height: 1920 },
      portrait: { width: 1080, height: 1350 },
      square: { width: 1080, height: 1080 },
    }
    const nextSize = dimensions[format]
    setStory((current) => {
      const scaleX = nextSize.width / current.canvas.width
      const scaleY = nextSize.height / current.canvas.height

      return {
        ...current,
        updatedAt: new Date().toISOString(),
        canvas: { ...current.canvas, format, ...nextSize },
        cells: current.cells?.map((cell) => {
          if (cell.shape !== 'circle') return cell
          const height = cell.width * nextSize.width / nextSize.height
          const centerY = cell.y + cell.height / 2
          return {
            ...cell,
            height,
            y: Math.max(0, Math.min(1 - height, centerY - height / 2)),
          }
        }),
        // Геометрические круги сохраняют реальные квадратные пропорции при смене формата.
        // Масштабируем абсолютные рамки фотографий.
        layers: current.layers.map((layer) => {
          if (layer.type === 'text') {
            return {
              ...layer,
              transform: {
                ...layer.transform,
                x: layer.transform.x * scaleX,
                y: layer.transform.y * scaleY,
                width: layer.transform.width * scaleX,
                height: layer.transform.height * scaleY,
              },
            }
          }
          if (layer.type !== 'photo') return layer
          const cell = current.cells?.find((item) => item.id === layer.cellId)
          const scaleFrame = (frame: PhotoLayer['frameOverride']) => frame ? {
            ...frame,
            x: frame.x * scaleX,
            y: frame.y * scaleY,
            width: frame.width * scaleX,
            height: frame.height * scaleY,
          } : undefined

          if (cell) {
            return {
              ...layer,
              transform: {
                ...layer.transform,
                x: cell.x * nextSize.width,
                y: cell.y * nextSize.height,
                width: cell.width * nextSize.width,
                height: cell.height * nextSize.height,
              },
              frameOverride: scaleFrame(layer.frameOverride),
            }
          }

          return {
            ...layer,
            transform: {
              ...layer.transform,
              x: layer.transform.x * scaleX,
              y: layer.transform.y * scaleY,
              width: layer.transform.width * scaleX,
              height: layer.transform.height * scaleY,
            },
            frameOverride: scaleFrame(layer.frameOverride),
          }
        }),
      }
    })
  }

  function applyPhotoLayout(layoutId: string) {
    const photos = story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo')
    const layout = [...photoLayouts(photos.length), ...filmLayoutOptions(photos.length, story.canvas.width, story.canvas.height)].find((item) => item.id === layoutId)
    if (!layout) return
    setStory((current) => {
      const cells: CanvasCell[] = createSpacedCells(layout, current, layoutGap, layoutPadding, layoutRadius)
      return {
        ...current,
        updatedAt: new Date().toISOString(),
        layoutId: layout.id,
        cells,
        layers: current.layers.map((layer) => {
          const index = photos.findIndex((photo) => photo.id === layer.id)
          if (index < 0 || layer.type !== 'photo') return layer
          const cell = cells[index]
          return {
            ...layer,
            cellId: cell.id,
            frameOverride: undefined,
            fit: 'cover',
            zoom: 1,
            panX: 0,
            panY: 0,
            imageRotation: 0,
            transform: {
              ...layer.transform,
              ...(layout.id.startsWith('polaroid-') ? { rotation: layout.id === 'polaroid-grid' ? [-7, 5, -3, 6, -5, 2][index % 6] : layout.id === 'polaroid-tilt' ? -4 : 0 } : {}),
              x: cell.x * current.canvas.width,
              y: cell.y * current.canvas.height,
              width: cell.width * current.canvas.width,
              height: cell.height * current.canvas.height,
            },
          }
        }),
      }
    })
    setSelectedLayoutId(layout.id)
    setLayoutMessage('Применён макет «' + layout.name + '».')
  }

  function removeSelectedPhoto() {
    if (!selectedLayerId) return
    const selected = story.layers.find((layer) => layer.id === selectedLayerId)
    if (!selected || selected.type !== 'photo') return
    setPendingPhotoDeleteId(selected.id)
  }

  function confirmPhotoDeletion(removeCell: boolean) {
    if (!pendingPhotoDeleteId) return
    const photoId = pendingPhotoDeleteId
    const remainingPhotos = story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo' && layer.id !== photoId)
    const layout = removeCell && remainingPhotos.length > 0 ? photoLayouts(remainingPhotos.length)[0] : null
    const cells = removeCell && layout ? createSpacedCells(layout, story, layoutGap, layoutPadding, layoutRadius) : null

    setStory((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      ...(removeCell ? {
        layoutId: layout?.id ?? current.layoutId,
        cells: cells ?? [],
        layers: current.layers.filter((layer) => layer.id !== photoId).map((layer) => {
          if (!removeCell || layer.type !== 'photo' || !cells) return layer
          const index = remainingPhotos.findIndex((photo) => photo.id === layer.id)
          const cell = cells[index]
          if (!cell) return layer
          return {
            ...layer,
            cellId: cell.id,
            transform: { ...layer.transform, x: cell.x * current.canvas.width, y: cell.y * current.canvas.height, width: cell.width * current.canvas.width, height: cell.height * current.canvas.height },
          }
        }),
      } : {
        layers: current.layers.filter((layer) => layer.id !== photoId),
      }),
    }))
    if (removeCell && layout) setSelectedLayoutId(layout.id)
    setSelectedLayerId(null)
    userSelectedPhotoId.current = null
    setPendingPhotoDeleteId(null)
  }

  function rotateSelectedPhoto() {
    if (!selectedLayerId) return
    setStory((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      layers: current.layers.map((layer) => layer.id === selectedLayerId && layer.type === 'photo'
        ? { ...layer, imageRotation: ((layer.imageRotation ?? 0) + 90) % 360 }
        : layer),
    }))
  }

  function moveLayer(layerId: string, direction: 'up' | 'down') {
    setStory((current) => {
      const index = current.layers.findIndex((layer) => layer.id === layerId)
      const targetIndex = direction === 'up' ? index + 1 : index - 1
      if (index < 0 || targetIndex < 0 || targetIndex >= current.layers.length) return current

      const layers = [...current.layers]
      ;[layers[index], layers[targetIndex]] = [layers[targetIndex], layers[index]]
      return { ...current, updatedAt: new Date().toISOString(), layers }
    })
  }


  function addTextLayer() {
    const id = createId()
    const layer: TextLayer = {
      id,
      type: 'text',
      name: 'Новый текст',
      text: '',
      fontFamily: 'Manrope',
      fontSize: 76,
      color: '#292521',
      align: 'center',
      lineHeight: 1.2,
      letterSpacing: 0,
      background: null,
      backgroundOpacity: 1,
      padding: 12,
      fontWeight: 600,
      visible: true,
      locked: false,
      transform: {
        x: story.canvas.width * 0.1,
        y: story.canvas.height * 0.38,
        width: story.canvas.width * 0.8,
        height: story.canvas.height * 0.24,
        rotation: 0,
        opacity: 1,
      },
    }
    setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: [...current.layers, layer] }))
    setSelectedLayerId(id)
    setActiveTool('Текст')
    setMobilePanelOpen(true)
  }

  function updateSelectedText(patch: Partial<TextLayer>) {
    if (!selectedTextLayer) return
    setStory((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      layers: current.layers.map((layer) => layer.id === selectedTextLayer.id && layer.type === 'text' ? { ...layer, ...patch } : layer),
    }))
  }


  async function downloadStory() {
    let mobilePreview: Window | null = null
    const isAppleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    try {
      // На iPhone/iPad браузер теряет разрешение на скачивание после асинхронной подготовки PNG.
      // Открываем вкладку сразу по нажатию, а готовое изображение подставляем в неё позже.
      if (isAppleMobile) mobilePreview = window.open('about:blank', '_blank')
      await waitForPhotoAssets()
      await document.fonts.ready
      const output = document.createElement('canvas')
      output.width = story.canvas.width
      output.height = story.canvas.height
      const context = output.getContext('2d')
      if (!context) throw new Error('Не удалось создать изображение')
      context.fillStyle = story.canvas.background || FRAME_BACKGROUND
      context.fillRect(0, 0, output.width, output.height)

      for (const cell of story.cells ?? []) {
        const x = cell.x * output.width
        const y = cell.y * output.height
        const width = cell.width * output.width
        const height = cell.height * output.height
        context.save()
        context.translate(x, y)
        traceCellShape(context, cell.shape, width, height)
        context.fillStyle = cell.background || FRAME_BACKGROUND
        context.fill()
        context.restore()
      }

      for (const layer of story.layers) {
        if (!layer.visible) continue
        if (layer.type === 'text') {
          const { x, y, width, height, rotation, opacity } = layer.transform
          const padding = layer.background ? (layer.padding ?? 8) : 0
          context.save()
          context.globalAlpha = opacity
          context.translate(x + width / 2, y + height / 2)
          context.rotate(rotation * Math.PI / 180)
          if (layer.background) {
            context.save()
            context.globalAlpha = opacity * (layer.backgroundOpacity ?? 1)
            context.fillStyle = layer.background
            context.fillRect(-width / 2, -height / 2, width, height)
            context.restore()
          }
          context.font = `${layer.italic ? 'italic ' : ''}${layer.fontWeight ?? 400} ${layer.fontSize}px "${layer.fontFamily}"`
          context.textBaseline = 'top'
          context.textAlign = layer.align
          context.lineJoin = 'round'
          context.shadowColor = colorWithOpacity(layer.shadowColor || '#000000', layer.shadowOpacity ?? 1)
          context.shadowBlur = layer.shadowBlur ?? 0
          context.shadowOffsetX = layer.shadowX ?? 0
          context.shadowOffsetY = layer.shadowY ?? 0
          const maxWidth = Math.max(1, width - padding * 2)
          const letterSpacing = layer.letterSpacing ?? 0
          const measure = (value: string) => context.measureText(value).width + Math.max(0, value.length - 1) * letterSpacing
          const lines: string[] = []
          for (const paragraph of layer.text.split('\n')) {
            const words = paragraph.split(/\s+/)
            let line = ''
            for (const word of words) {
              const candidate = line ? line + ' ' + word : word
              if (line && measure(candidate) > maxWidth) { lines.push(line); line = word }
              else line = candidate
            }
            lines.push(line)
          }
          const lineHeight = layer.fontSize * (layer.lineHeight > 0 ? Math.max(1, layer.lineHeight) : 1.2)
          let textY = -height / 2 + padding
          for (const line of lines) {
            const textX = layer.align === 'left' ? -width / 2 + padding : layer.align === 'right' ? width / 2 - padding : 0
            if ((layer.strokeWidth ?? 0) > 0) {
              context.strokeStyle = colorWithOpacity(layer.strokeColor || '#ffffff', layer.strokeOpacity ?? 1)
              context.lineWidth = layer.strokeWidth ?? 0
              if (letterSpacing === 0) context.strokeText(line, textX, textY, maxWidth)
              else {
                const chars = Array.from(line)
                const totalWidth = chars.reduce((sum, char) => sum + context.measureText(char).width, 0) + Math.max(0, chars.length - 1) * letterSpacing
                let charX = layer.align === 'left' ? -width / 2 + padding : layer.align === 'right' ? width / 2 - padding - totalWidth : -totalWidth / 2
                for (const char of chars) {
                  context.strokeText(char, charX, textY)
                  charX += context.measureText(char).width + letterSpacing
                }
              }
            }
            context.fillStyle = layer.color
            if (letterSpacing === 0) context.fillText(line, textX, textY, maxWidth)
            else {
              const chars = Array.from(line)
              const totalWidth = chars.reduce((sum, char) => sum + context.measureText(char).width, 0) + Math.max(0, chars.length - 1) * letterSpacing
              let charX = layer.align === 'left' ? -width / 2 + padding : layer.align === 'right' ? width / 2 - padding - totalWidth : -totalWidth / 2
              for (const char of chars) {
                context.fillText(char, charX, textY)
                charX += context.measureText(char).width + letterSpacing
              }
            }
            if (layer.underline || layer.strikethrough) {
              const decorationWidth = Math.min(maxWidth, measure(line))
              const decorationX = layer.align === 'left' ? -width / 2 + padding : layer.align === 'right' ? width / 2 - padding - decorationWidth : -decorationWidth / 2
              const decorationHeight = Math.max(1, layer.fontSize * 0.045)
              if (layer.underline) context.fillRect(decorationX, textY + layer.fontSize * 1.06, decorationWidth, decorationHeight)
              if (layer.strikethrough) context.fillRect(decorationX, textY + layer.fontSize * 0.55, decorationWidth, decorationHeight)
            }
            textY += lineHeight
          }
          context.restore()
          continue
        }
        if (layer.type !== 'photo') continue
        const url = getPhotoAssetUrl(layer.assetId)
        if (!url) continue
        const image = new Image()
        image.src = url
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve()
          image.onerror = () => reject(new Error('Не удалось загрузить одну из фотографий'))
        })
        const linkedCell = story.cells?.find((cell) => cell.id === layer.cellId)
        const frame = linkedCell
          ? layer.frameOverride ?? {
              x: linkedCell.x * output.width,
              y: linkedCell.y * output.height,
              width: linkedCell.width * output.width,
              height: linkedCell.height * output.height,
              rotation: layer.transform.rotation,
              opacity: layer.transform.opacity,
            }
          : layer.transform
        const x = frame.x
        const y = frame.y
        const width = frame.width
        const height = frame.height
        const fitScale = layer.fit === 'contain'
          ? Math.min(width / image.naturalWidth, height / image.naturalHeight)
          : Math.max(width / image.naturalWidth, height / image.naturalHeight)
        const imageWidth = image.naturalWidth * fitScale * (layer.zoom ?? 1)
        const imageHeight = image.naturalHeight * fitScale * (layer.zoom ?? 1)
        const centerX = x + width / 2
        const centerY = y + height / 2
        context.save()
        context.globalAlpha = frame.opacity
        context.translate(centerX, centerY)
        context.rotate((frame.rotation * Math.PI) / 180)
        if (linkedCell) {
          context.translate(-width / 2, -height / 2)
          traceCellShape(context, linkedCell.shape, width, height)
          context.clip()
          context.translate(width / 2, height / 2)
        } else {
          context.beginPath()
          context.rect(-width / 2, -height / 2, width, height)
          context.clip()
        }
        if (linkedCell && !isOverlapLayout(story.layoutId) && Number(layer.filters?.opacity ?? 100) < 100) {
          context.save()
          context.filter = 'none'
          context.globalAlpha = 1
          context.fillStyle = '#ffffff'
          context.fillRect(-width / 2, -height / 2, width, height)
          context.restore()
        }
        context.translate((layer.panX ?? 0), (layer.panY ?? 0))
        context.rotate(((layer.imageRotation ?? 0) * Math.PI) / 180)
        context.filter = photoFilterCss(layer.filters, story.layoutId)
        context.drawImage(image, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight)
        context.filter = 'none'
        context.restore()
      }

      const blob = await new Promise<Blob>((resolve, reject) => {
        output.toBlob((result) => result ? resolve(result) : reject(new Error('Не удалось подготовить файл для скачивания')), 'image/png')
      })
      const fileUrl = URL.createObjectURL(blob)
      if (mobilePreview) {
        mobilePreview.location.href = fileUrl
        window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60000)
        setSavedNotice('Изображение открыто в новой вкладке. Сохраните его через меню браузера.')
      } else {
        const link = document.createElement('a')
        const safeName = (story.name || 'stories-studio').replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 40) || 'stories-studio'
        link.href = fileUrl
        link.download = safeName + '.png'
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(fileUrl), 10000)
        setSavedNotice('Изображение скачано')
      }
      setStorageError(null)
    } catch (error) {
      mobilePreview?.close()
      console.error('Не удалось скачать композицию:', error)
      setStorageError(error instanceof Error ? error.message : 'Не удалось скачать композицию.')
    }
  }

  async function restoreDraft() {
    if (!draftCandidate) return
    try {
      await restorePhotoAssets(draftCandidate)
      restoreEditorSettings(draftCandidate)
      setStory(draftCandidate)
      lastSavedStoryUpdatedAtRef.current = draftCandidate.updatedAt
      await clearDraft()
      setSelectedLayerId(null)
      setDraftCandidate(null)
      openEditor()
    } catch (error) {
      console.error('Не удалось восстановить черновик:', error)
      setStorageError('Не удалось восстановить фотографии из черновика.')
    }
  }

  async function discardDraft() {
    try {
      await clearDraft()
      setDraftCandidate(null)
    } catch (error) {
      console.error('Не удалось удалить черновик:', error)
      setStorageError('Не удалось удалить черновик.')
    }
  }

  async function saveCurrentProject() {
    const name = projectName.trim().slice(0, 40)
    if (!name || savingProject) return
    setSavingProject(true)
    const document: StoryDocument = { ...story, name, editorSettings: currentEditorSettings(), updatedAt: new Date().toISOString() }
    try {
      await waitForPhotoAssets()
      await persistProject(document)
      draftSessionRef.current += 1
      lastSavedStoryUpdatedAtRef.current = document.updatedAt
      await clearDraft()
      setStory(document)
      setSavedProjects(await listProjects())
      setSaveDialogOpen(false)
      setProjectName('')
      setSavedNotice(`Проект «${name}» сохранён`)
      setStorageError(null)
    } catch (error) {
      console.error('Не удалось сохранить проект:', error)
      const reason = error instanceof Error ? error.message : String(error)
      setStorageError(`Не удалось сохранить проект: ${reason}`)
    } finally {
      setSavingProject(false)
    }
  }

  async function confirmProjectDeletion() {
    try {
      await deleteProject(story.id)
      await clearDraft()
      setSavedProjects(await listProjects())
      setDeleteProjectDialogOpen(false)
      setStory(createEmptyStoryDocument())
      setSelectedLayerId(null)
      setStorageError(null)
      setSavedNotice(null)
      closeEditor()
    } catch (error) {
      console.error('Не удалось удалить проект:', error)
      const reason = error instanceof Error ? error.message : String(error)
      setStorageError(`Не удалось удалить проект: ${reason}`)
    }
  }
  async function openSavedProject(id: string) {
    try {
      const document = await loadProject(id)
      if (!document) return
      await restorePhotoAssets(document)
      restoreEditorSettings(document)
      lastSavedStoryUpdatedAtRef.current = document.updatedAt
      setStory(document)
      setSelectedLayerId(null)
      setStorageError(null)
      openEditor()
    } catch (error) {
      console.error('Не удалось открыть проект:', error)
      setStorageError('Не удалось открыть проект и его фотографии.')
    }
  }

  if (editorOpen) {
    return (
      <main className="editor">
      {draftCandidate && (
        <div className="notice-backdrop"><section className="notice-modal project-dialog" role="dialog" aria-modal="true" aria-labelledby="draft-recovery-title">
          <h2 id="draft-recovery-title">Восстановить черновик?</h2><p>Найдены изменения, сохранённые перед закрытием страницы.</p>
          <div className="project-dialog-actions"><button className="panel-action" onClick={restoreDraft}>Восстановить</button><button className="panel-action" onClick={discardDraft}>Удалить черновик</button></div>
        </section></div>
      )}
      {saveDialogOpen && createPortal(
        <div className="notice-backdrop project-save-backdrop"><section className="notice-modal project-dialog" role="dialog" aria-modal="true" aria-labelledby="save-project-title">
          <button type="button" className="photo-modal-close" aria-label="Закрыть" onClick={() => setSaveDialogOpen(false)}>×</button>
          <h2 id="save-project-title">{story.name ? 'Изменить название проекта' : 'Сохранить проект'}</h2>
          <input className="project-name-input" value={projectName} onChange={(event) => setProjectName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void saveCurrentProject() }} placeholder="Название проекта" maxLength={40} />
          <div className="project-dialog-actions"><button type="button" className="panel-action save-project-confirm" disabled={!projectName.trim() || savingProject} onClick={() => void saveCurrentProject()}>{savingProject ? 'Сохраняем…' : 'Сохранить'}</button></div>
        </section></div>,
        document.body
      )}
      {deleteProjectDialogOpen && createPortal(
        <div className="notice-backdrop project-save-backdrop"><section className="notice-modal project-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-project-title">
          <button type="button" className="photo-modal-close" aria-label="Закрыть" onClick={() => setDeleteProjectDialogOpen(false)}>×</button>
          <h2 id="delete-project-title">Удалить проект?</h2>
          <p>Проект «{story.name || 'Новая история'}» будет удалён из списка сохранённых проектов. Это действие нельзя отменить.</p>
          <div className="project-dialog-actions">
            <button type="button" className="panel-action" onClick={() => setDeleteProjectDialogOpen(false)}>Отмена</button>
            <button type="button" className="panel-action project-delete-confirm" onClick={() => void confirmProjectDeletion()}>Удалить</button>
          </div>
        </section></div>,
        document.body
      )}
      {savedNotice && <div className="save-success-toast" role="status"><span className="save-success-mark">✓</span><span>{savedNotice}</span></div>}
      {storageError && <div className="storage-error" role="status">{storageError}<button type="button" onClick={() => setStorageError(null)} aria-label="Закрыть сообщение">×</button></div>}
      {pendingPhotoUpload && (
        <div className="notice-backdrop">
          <section className="notice-modal photo-upload-modal" role="dialog" aria-modal="true" aria-labelledby="photo-upload-title">
            <button type="button" className="photo-modal-close" aria-label="Закрыть" onClick={() => setPendingPhotoUpload(null)}>×</button>
            <h2 id="photo-upload-title">Добавить фотографию</h2>
            <div className="photo-capacity-actions">
              {pendingPhotoUpload.files.length === 1 && pendingPhotoUpload.selectedLayerId && story.layers.some((layer) => layer.id === pendingPhotoUpload.selectedLayerId && layer.type === 'photo') && (
                <button className="panel-action" onClick={() => resolvePendingPhotoUpload('replace')}>Заменить выбранную</button>
              )}
              <button className="panel-action" onClick={() => resolvePendingPhotoUpload('add-cell')}>Добавить в новую ячейку</button>
            </div>
          </section>
        </div>
      )}
      {pendingPhotoDeleteId && (
        <div className="notice-backdrop">
          <section className="notice-modal photo-delete-modal" role="dialog" aria-modal="true" aria-labelledby="photo-delete-title">
            <button type="button" className="photo-modal-close" aria-label="Закрыть" onClick={() => setPendingPhotoDeleteId(null)}>×</button>
            <h2 id="photo-delete-title">Удалить фотографию</h2>
            <div className="photo-capacity-actions photo-delete-actions">
              <button className="panel-action" onClick={() => confirmPhotoDeletion(false)}>Оставить пустую ячейку</button>
              <button className="panel-action" onClick={() => confirmPhotoDeletion(true)}>Удалить вместе с ячейкой</button>
            </div>
          </section>
        </div>
      )}
      {photoLimitNotice && (
        <div className="notice-backdrop">
          <section className="notice-modal photo-delete-modal photo-limit-modal" role="dialog" aria-modal="true" aria-labelledby="photo-limit-title">
            <button type="button" className="photo-modal-close" aria-label="Закрыть" onClick={() => setPhotoLimitNotice(null)}>×</button>
            <h2 id="photo-limit-title">Лимит фотографий</h2>
            <p>Принято фотографий: <strong>{photoLimitNotice.accepted}</strong>.</p>
            <p>Не загружено: <strong>{photoLimitNotice.rejected}</strong>.</p>
            <p>* Максимум в проекте — 6 фотографий.</p>
          </section>
        </div>
      )}

        <header className="editor-topbar">
          <button className="back-button" onClick={closeEditor} aria-label="Вернуться на главную"><span aria-hidden="true">←</span></button>
          <button className="brand editor-home-brand" type="button" onClick={closeEditor} aria-label="Вернуться на главную"><img src="./favicon.svg" alt="" /><span>Stories Studio</span></button>
          <div className="editor-project-controls">
            <span className="editor-project-title" title={story.name || 'Новая история'}><span className="project-title-desktop">{(story.name || 'Новая история').length > 20 ? `${(story.name || 'Новая история').slice(0, 20)}…` : (story.name || 'Новая история')}</span><span className="project-title-mobile">{(story.name || 'Новая история').length > 11 ? `${(story.name || 'Новая история').slice(0, 11)}…` : (story.name || 'Новая история')}</span></span>
            <button className="project-toolbar-button" type="button" aria-label="Изменить название проекта" title="Изменить название" onClick={() => { setProjectName(story.name); setSaveDialogOpen(true) }}><span aria-hidden="true">✎</span></button>
            {story.name && <button className="project-toolbar-button project-toolbar-delete" type="button" aria-label="Удалить проект" title="Удалить проект" onClick={() => setDeleteProjectDialogOpen(true)}><EditorIcon name="trash" size={17} /></button>}
            <button className="save-button" type="button" aria-label="Сохранить" title="Сохранить" onClick={() => { setProjectName(story.name); setSaveDialogOpen(true) }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h12l4 4v14H3V3h2Zm2 0v6h10V3M7 21v-8h10v8" /></svg></button>
            <button className="download-button" type="button" aria-label="Скачать композицию" title="Скачать PNG" onClick={() => void downloadStory()}><EditorIcon name="download" size={18} /><span>Скачать</span></button>
          </div>
        </header>

        <div className="editor-workspace">
          <div className="canvas-area">
            <Canvas settings={story.canvas}>
              {(isOverlapLayout(story.layoutId) ? [] : story.cells ?? []).map((cell) => (
                <div
                  key={cell.id}
                  className="canvas-layout-cell"
                  aria-label={cell.name}
                  style={{
                    position: 'absolute',
                    left: `${cell.x * 100}%`,
                    top: `${cell.y * 100}%`,
                    width: `${cell.width * 100}%`,
                    height: `${cell.height * 100}%`,
                    boxSizing: 'border-box',
                    border: story.layoutId?.startsWith('polaroid-') || story.layoutId?.startsWith('film-') ? 'none' : '1px solid #b9aa98',
                    borderRadius: `${cell.cornerRadius}px`,
                    clipPath: geometryClipPath(cell.shape),
                    background: story.layoutId?.startsWith('polaroid-') || story.layoutId?.startsWith('film-') ? 'transparent' : '#b9aa98',
                    pointerEvents: 'none',
                  }}
                />
              ))}
              {story.layers.some((layer) => layer.type === 'photo') ? (
                story.layers.filter((layer) => layer.type === 'photo').map((layer) => {
                  const url = getPhotoAssetUrl(layer.assetId)
                  const linkedCell = story.cells?.find((cell) => cell.id === layer.cellId)
                  const frameTransform = linkedCell
                    ? layer.frameOverride ?? { x: linkedCell.x * story.canvas.width, y: linkedCell.y * story.canvas.height, width: linkedCell.width * story.canvas.width, height: linkedCell.height * story.canvas.height, rotation: layer.transform.rotation, opacity: layer.transform.opacity }
                    : layer.transform
                  return url && layer.visible ? <div
                    key={layer.id}
                    className={[ "canvas-photo-frame", selectedLayerId === layer.id ? "selected" : "", story.layoutId?.startsWith("polaroid-") ? "layout-polaroid" : "", story.layoutId?.startsWith("film-") ? "layout-film" : "", story.layoutId ? `layout-${story.layoutId}` : "" ].filter(Boolean).join(" ")}
                    style={{ position: 'absolute', left: `${frameTransform.x / story.canvas.width * 100}%`, top: `${frameTransform.y / story.canvas.height * 100}%`, width: `${frameTransform.width / story.canvas.width * 100}%`, height: `${frameTransform.height / story.canvas.height * 100}%`, opacity: frameTransform.opacity, zIndex: story.layers.findIndex((item) => item.id === layer.id) + 1, transform: `rotate(${frameTransform.rotation}deg)` }}
                  onPointerDown={(event) => {
                      if (layer.locked) return
                      event.preventDefault()
                      event.stopPropagation()
                      const bounds = event.currentTarget.getBoundingClientRect()
                      activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY, layerId: layer.id })
                      event.currentTarget.setPointerCapture(event.pointerId)
                      const entries = Array.from(activePointers.current.entries()).filter(([, pointer]) => pointer.layerId === layer.id).slice(-2)
                      if (entries.length >= 2) {
                        const [first, second] = entries.map((entry) => entry[1])
                        pinchState.current = { layerId: layer.id, pointerIds: [entries[0][0], entries[1][0]], startDistance: Math.hypot(second.x - first.x, second.y - first.y), startAngle: Math.atan2(second.y - first.y, second.x - first.x), startZoom: layer.zoom ?? 1, startRotation: layer.imageRotation ?? 0 }
                        dragState.current = null
                      } else {
                        const image = event.currentTarget.querySelector('img')
                        const zoom = layer.zoom ?? 1
                        const fitScale = image?.naturalWidth && image?.naturalHeight
                          ? (layer.fit === 'contain' ? Math.min(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight) : Math.max(bounds.width / image.naturalWidth, bounds.height / image.naturalHeight))
                          : 0
                        const isFreePositionLayout = isOverlapLayout(story.layoutId)
                        const canvasBounds = event.currentTarget.closest('.story-canvas')?.getBoundingClientRect()
                        const dragBounds = isFreePositionLayout && canvasBounds ? canvasBounds : bounds
                        // The capsule clips the image to the middle 36% of its frame.
                        // Pan limits must use that visible height, not the full rectangular frame.
                        const panBoundsHeight = linkedCell?.shape === 'capsule' ? bounds.height * 0.36 : bounds.height
                        dragState.current = {
                          layerId: layer.id,
                          pointerX: event.clientX,
                          pointerY: event.clientY,
                          startPanX: layer.panX ?? 0,
                          startPanY: layer.panY ?? 0,
                          maxPanX: image ? Math.max(0, (Math.abs(image.naturalWidth * fitScale * zoom * Math.cos((layer.imageRotation ?? 0) * Math.PI / 180)) + Math.abs(image.naturalHeight * fitScale * zoom * Math.sin((layer.imageRotation ?? 0) * Math.PI / 180)) - bounds.width) / 2 / bounds.width * frameTransform.width) : 0,
                          maxPanY: image ? Math.max(0, (Math.abs(image.naturalWidth * fitScale * zoom * Math.sin((layer.imageRotation ?? 0) * Math.PI / 180)) + Math.abs(image.naturalHeight * fitScale * zoom * Math.cos((layer.imageRotation ?? 0) * Math.PI / 180)) - panBoundsHeight) / 2 / bounds.height * frameTransform.height) : 0,
                          frameWidth: dragBounds.width,
                          frameHeight: dragBounds.height,
                          hasMoved: false,
                          mode: isFreePositionLayout ? 'frame' : 'image',
                          startFrame: { ...frameTransform },
                        }
                      }
                      setSelectedLayerId(layer.id)
                      userSelectedPhotoId.current = layer.type === 'photo' ? layer.id : null
                    }}
                    onPointerMove={(event) => {
                      if (activePointers.current.has(event.pointerId)) activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY, layerId: layer.id })
                      const pinch = pinchState.current
                      if (pinch?.layerId === layer.id) {
                        const first = activePointers.current.get(pinch.pointerIds[0])
                        const second = activePointers.current.get(pinch.pointerIds[1])
                        if (!first || !second) return
                        const distance = Math.hypot(second.x - first.x, second.y - first.y)
                        const distanceRatio = distance / Math.max(1, pinch.startDistance)
                        const zoom = Math.max(0.01, Math.min(10000, pinch.startZoom * Math.pow(distanceRatio, 0.72)))
                        const angle = Math.atan2(second.y - first.y, second.x - first.x)
                        let angleDelta = angle - pinch.startAngle
                        if (angleDelta > Math.PI) angleDelta -= Math.PI * 2
                        if (angleDelta < -Math.PI) angleDelta += Math.PI * 2
                        const imageRotation = pinch.startRotation + angleDelta * 180 / Math.PI
                        schedulePhotoLayerPatch(layer.id, { zoom, imageRotation })
                        return
                      }
                      const drag = dragState.current
                      if (!drag || drag.layerId !== layer.id) return
                      if (!drag.hasMoved) {
                        if (Math.hypot(event.clientX - drag.pointerX, event.clientY - drag.pointerY) < 8) return
                        drag.pointerX = event.clientX
                        drag.pointerY = event.clientY
                        drag.hasMoved = true
                        return
                      }
                      if (drag.mode === 'frame') {
                        const deltaX = (event.clientX - drag.pointerX) / drag.frameWidth * story.canvas.width
                        const deltaY = (event.clientY - drag.pointerY) / drag.frameHeight * story.canvas.height
                        drag.pointerX = event.clientX
                        drag.pointerY = event.clientY
                        drag.startFrame = {
                          ...drag.startFrame,
                          x: Math.max(-drag.startFrame.width + 24, Math.min(story.canvas.width - 24, drag.startFrame.x + deltaX)),
                          y: Math.max(-drag.startFrame.height + 24, Math.min(story.canvas.height - 24, drag.startFrame.y + deltaY)),
                        }
                        schedulePhotoLayerPatch(layer.id, { frameOverride: drag.startFrame })
                      } else {
                        const deltaX = (event.clientX - drag.pointerX) / drag.frameWidth * frameTransform.width
                        const deltaY = (event.clientY - drag.pointerY) / drag.frameHeight * frameTransform.height
                        drag.pointerX = event.clientX
                        drag.pointerY = event.clientY
                        // Allow the image to move freely inside its clipping frame, even when zoomed out.
                        drag.startPanX += deltaX
                        drag.startPanY += deltaY
                        const panX = drag.startPanX
                        const panY = drag.startPanY
                        schedulePhotoLayerPatch(layer.id, { panX, panY })
                      }
                    }}
                    onPointerUp={(event) => {
                      flushPhotoLayerPatches()
                      activePointers.current.delete(event.pointerId)
                      if (pinchState.current?.pointerIds.includes(event.pointerId)) pinchState.current = null
                      const drag = dragState.current
                      if (drag?.layerId === layer.id && drag.mode === 'image' && drag.hasMoved && layer.cellId && !pinchState.current) {
                        const canvasBounds = event.currentTarget.closest('.story-canvas')?.getBoundingClientRect()
                        if (canvasBounds && canvasBounds.width > 0 && canvasBounds.height > 0) {
                          const x = (event.clientX - canvasBounds.left) / canvasBounds.width
                          const y = (event.clientY - canvasBounds.top) / canvasBounds.height
                          const targetCell = (story.cells ?? []).find((cell) =>
                            x >= cell.x && x <= cell.x + cell.width && y >= cell.y && y <= cell.y + cell.height
                          )
                          if (targetCell && targetCell.id !== layer.cellId) {
                            setStory((current) => {
                              const targetLayer = current.layers.find((item): item is PhotoLayer => item.type === 'photo' && item.cellId === targetCell.id)
                              if (targetLayer?.locked) return current
                              return {
                                ...current,
                                updatedAt: new Date().toISOString(),
                                layers: current.layers.map((item) => {
                                  if (item.type !== 'photo') return item
                                  if (item.id === layer.id) return { ...item, cellId: targetCell.id, frameOverride: undefined }
                                  if (item.id === targetLayer?.id) return { ...item, cellId: layer.cellId, frameOverride: undefined }
                                  return item
                                }),
                              }
                            })
                          }
                        }
                      }
                      dragState.current = null
                    }}
                    onPointerCancel={(event) => {
                      flushPhotoLayerPatches()
                      activePointers.current.delete(event.pointerId)
                      pinchState.current = null
                      dragState.current = null
                    }}
                    onWheel={(event) => {
                      if (layer.locked) return
                      const pendingPatch = pendingPhotoPatches.current.get(layer.id)
                      const currentZoom = pendingPatch?.zoom ?? layer.zoom ?? 1
                      event.preventDefault()
                      const wheelFactor = Math.exp(Math.max(-8, Math.min(8, -event.deltaY * 0.00035)))
                      const zoom = Math.max(0.01, Math.min(10000, currentZoom * wheelFactor))
                      const bounds = event.currentTarget.getBoundingClientRect()
                      const cursorX = (event.clientX - bounds.left - bounds.width / 2) / bounds.width * frameTransform.width
                      const cursorY = (event.clientY - bounds.top - bounds.height / 2) / bounds.height * frameTransform.height
                      const currentPanX = pendingPatch?.panX ?? layer.panX ?? 0
                      const currentPanY = pendingPatch?.panY ?? layer.panY ?? 0
                      const zoomRatio = zoom / currentZoom
                      const panX = currentPanX + (cursorX - currentPanX) * (1 - zoomRatio)
                      const panY = currentPanY + (cursorY - currentPanY) * (1 - zoomRatio)
                      schedulePhotoLayerPatch(layer.id, { zoom, panX, panY })
                    }}
                  >
                    <div className="canvas-photo-viewport" style={{ background: isOverlapLayout(story.layoutId) ? 'transparent' : (Number(layer.filters?.opacity ?? 100) < 100 ? '#ffffff' : linkedCell?.background || FRAME_BACKGROUND), ...(linkedCell ? { borderRadius: `${linkedCell.cornerRadius}px`, clipPath: geometryClipPath(linkedCell.shape) } : {}) }}>
                    <img
                      className="canvas-photo"
                      src={url}
                      alt={layer.name}
                      draggable={false}
                      onLoad={(event) => {
                        const image = event.currentTarget
                        if (image.naturalWidth && image.naturalHeight) {
                          setPhotoDimensions((current) => current[layer.id]?.width === image.naturalWidth && current[layer.id]?.height === image.naturalHeight
                            ? current
                            : { ...current, [layer.id]: { width: image.naturalWidth, height: image.naturalHeight } })
                        }
                      }}
                      style={(() => {
                        const dimensions = photoDimensions[layer.id]
                        if (!dimensions) return { width: '100%', height: '100%', objectFit: 'cover' as const }
                        const fitScale = layer.fit === 'contain' ? Math.min(frameTransform.width / dimensions.width, frameTransform.height / dimensions.height) : Math.max(frameTransform.width / dimensions.width, frameTransform.height / dimensions.height)
                        const imageWidth = dimensions.width * fitScale / frameTransform.width * 100
                        const imageHeight = dimensions.height * fitScale / frameTransform.height * 100
                        return {
                          position: 'absolute' as const,
                          left: `calc(50% + ${(layer.panX ?? 0) / frameTransform.width * 100}%)`,
                          top: `calc(50% + ${(layer.panY ?? 0) / frameTransform.height * 100}%)`,
                          width: `${imageWidth}%`,
                          height: `${imageHeight}%`,
                          maxWidth: 'none',
                          objectFit: 'fill' as const,
                          transform: `translate(-50%, -50%) scale(${layer.zoom ?? 1}) rotate(${layer.imageRotation ?? 0}deg)`,
                          transformOrigin: 'center',
                          filter: photoFilterCss(layer.filters, story.layoutId),
                        }
                      })()}
                    />
                    </div>
                    {layer.locked && <div className="canvas-photo-lock" aria-label="Слой заблокирован" title="Слой заблокирован"><EditorIcon name="lock" size={30} /></div>}

                    {selectedLayerId === layer.id && !layer.locked && (['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                      <button
                        key={corner}
                        type="button"
                        className={`transform-handle transform-handle-${corner}`}
                        aria-label="Изменить размер области фотографии"
                        onPointerDown={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          const bounds = event.currentTarget.closest('.story-canvas')?.getBoundingClientRect()
                          if (!bounds) return
                          resizeState.current = { layerId: layer.id, corner, pointerX: event.clientX, pointerY: event.clientY, start: { ...frameTransform }, startZoom: layer.zoom ?? 1, canvasWidth: bounds.width, canvasHeight: bounds.height }
                          event.currentTarget.setPointerCapture(event.pointerId)
                        }}
                        onPointerMove={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          const resize = resizeState.current
                          if (!resize || resize.layerId !== layer.id || resize.corner !== corner) return
                          const dx = (event.clientX - resize.pointerX) / resize.canvasWidth * story.canvas.width
                          const dy = (event.clientY - resize.pointerY) / resize.canvasHeight * story.canvas.height
                          const minWidth = story.canvas.width * 0.06
                          const minHeight = story.canvas.height * 0.06
                          const start = resize.start
                          let { x, y, width, height } = start
                          if (corner.includes('e')) width = Math.min(story.canvas.width - start.x, Math.max(minWidth, start.width + dx))
                          if (corner.includes('s')) height = Math.min(story.canvas.height - start.y, Math.max(minHeight, start.height + dy))
                          if (corner.includes('w')) {
                            const nextWidth = Math.min(start.x + start.width, Math.max(minWidth, start.width - dx))
                            x = start.x + start.width - nextWidth
                            width = nextWidth
                          }
                          if (corner.includes('n')) {
                            const nextHeight = Math.min(start.y + start.height, Math.max(minHeight, start.height - dy))
                            y = start.y + start.height - nextHeight
                            height = nextHeight
                          }
                          x = Math.max(0, Math.min(story.canvas.width - width, x))
                          y = Math.max(0, Math.min(story.canvas.height - height, y))
                          setStory((current) => ({
                            ...current,
                            updatedAt: new Date().toISOString(),
                            cells: story.layoutId?.startsWith('geo-')
                              ? current.cells?.map((cell) => cell.id === layer.cellId ? { ...cell, x: x / current.canvas.width, y: y / current.canvas.height, width: width / current.canvas.width, height: height / current.canvas.height } : cell)
                              : current.cells,
                            // В обычной сетке меняем масштаб фото, а в геометрии размер самой рамки.
                            layers: current.layers.map((item) => {
                              if (item.id !== layer.id || item.type !== 'photo') return item
                              if (item.cellId && !isOverlapLayout(story.layoutId) && !story.layoutId?.startsWith('geo-')) {
                                const scaleX = width / Math.max(1, start.width)
                                const scaleY = height / Math.max(1, start.height)
                                return { ...item, zoom: Math.max(0.01, resize.startZoom * Math.max(scaleX, scaleY)) }
                              }
                              if (item.cellId && story.layoutId?.startsWith('geo-')) return { ...item, frameOverride: undefined, transform: { ...item.transform, x, y, width, height } }
                              if (item.cellId) return { ...item, frameOverride: { ...start, x, y, width, height } }
                              return { ...item, transform: { ...start, x, y, width, height } }
                            }),
                          }))
                        }}
                        onPointerUp={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          resizeState.current = null
                        }}
                        onPointerCancel={() => { resizeState.current = null }}
                        onLostPointerCapture={() => { resizeState.current = null }}
                      />
                    ))}

                  </div> : null
                })
              ) : (
                <button className="canvas-empty" onClick={() => { window.history.pushState({}, '', '/create'); fileInput.current?.click() }}>
                  <span className="canvas-plus">+</span>
                  <strong>Добавить фотографию</strong>
                  <span>Выбери изображение для своей истории</span>
                </button>
              )}


              {story.layers.filter((layer): layer is TextLayer => layer.type === 'text' && layer.visible).map((layer) => (
                <div
                  key={layer.id}
                  className={selectedLayerId === layer.id ? 'canvas-text-layer selected' : 'canvas-text-layer'}
                  style={{
                    left: `${layer.transform.x / story.canvas.width * 100}%`,
                    top: `${layer.transform.y / story.canvas.height * 100}%`,
                    width: 'max-content',
                    height: 'auto',
                    maxWidth: '100%',
                    minWidth: '1px',
                    minHeight: '1em',
                    zIndex: story.layers.findIndex((item) => item.id === layer.id) + 1,
                    transform: `rotate(${layer.transform.rotation}deg)`,
                    fontFamily: layer.fontFamily,
                    fontSize: `${layer.fontSize / story.canvas.width * 100}cqw`,
                    fontWeight: layer.fontWeight ?? 400,
                    fontStyle: layer.italic ? 'italic' : 'normal',
                    textDecoration: [layer.underline ? 'underline' : '', layer.strikethrough ? 'line-through' : ''].filter(Boolean).join(' ') || 'none',
                    color: layer.color,
                    textAlign: layer.align,
                    lineHeight: layer.lineHeight > 0 ? Math.max(1, layer.lineHeight) : 1.2,
                    letterSpacing: `${layer.letterSpacing / story.canvas.width * 100}cqw`,
                    backgroundColor: layer.background ? colorWithOpacity(layer.background, layer.backgroundOpacity ?? 1) : 'transparent',
                    padding: `${(layer.background ? (layer.padding ?? 8) : 0) / story.canvas.width * 100}cqw`,
                    WebkitTextStrokeWidth: (layer.strokeWidth ?? 0) > 0 ? `${layer.strokeWidth! / story.canvas.width * 100}cqw` : '0px',
                    WebkitTextStrokeColor: layer.strokeColor || '#ffffff',
                    textShadow: (layer.shadowBlur ?? 0) > 0 ? `${(layer.shadowX ?? 0) / story.canvas.width * 100}cqw ${(layer.shadowY ?? 0) / story.canvas.width * 100}cqw ${(layer.shadowBlur ?? 0) / story.canvas.width * 100}cqw ${colorWithOpacity(layer.shadowColor || '#000000', layer.shadowOpacity ?? 1)}` : undefined,
                  }}
                  onWheel={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    if (layer.locked || !layer.fontSize) return
                    const factor = event.deltaY < 0 ? 1.08 : 1 / 1.08
                    const fontSize = Math.max(8, Math.min(500, layer.fontSize * factor))
                    const scale = fontSize / layer.fontSize
                    setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id && item.type === 'text' ? { ...item, fontSize, letterSpacing: item.letterSpacing * scale, transform: { ...item.transform, width: item.transform.width * scale, height: item.transform.height * scale } } : item) }))
                  }}
                  onPointerDown={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    setSelectedLayerId(layer.id)
                    if (layer.locked) return
                    const canvasBounds = event.currentTarget.closest('.story-canvas')?.getBoundingClientRect()
                    if (!canvasBounds) return
                    textDragState.current = { layerId: layer.id, mode: 'move', pointerX: event.clientX, pointerY: event.clientY, canvasWidth: canvasBounds.width, canvasHeight: canvasBounds.height, transform: { ...layer.transform }, fontSize: layer.fontSize, baseWidth: layer.transform.width, letterSpacing: layer.letterSpacing }
                    event.currentTarget.setPointerCapture(event.pointerId)
                  }}
                  onPointerMove={(event) => {
                    const drag = textDragState.current
                    if (!drag || drag.layerId !== layer.id || drag.mode !== 'move') return
                    const dx = (event.clientX - drag.pointerX) / drag.canvasWidth * story.canvas.width
                    const dy = (event.clientY - drag.pointerY) / drag.canvasHeight * story.canvas.height
                    drag.pointerX = event.clientX
                    drag.pointerY = event.clientY
                    drag.transform = {
                      ...drag.transform,
                      x: Math.max(-drag.transform.width + 12, Math.min(story.canvas.width - 12, drag.transform.x + dx)),
                      y: Math.max(-drag.transform.height + 12, Math.min(story.canvas.height - 12, drag.transform.y + dy)),
                    }
                    const transform = drag.transform
                    setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id && item.type === 'text' ? { ...item, transform } : item) }))
                  }}
                  onPointerUp={() => { textDragState.current = null }}
                  onPointerCancel={() => { textDragState.current = null }}
                >
                  <span className="canvas-text-content" style={{ opacity: layer.transform.opacity }}>{layer.text.replace(/^(Твой текст|Мой текст)/, '')}</span>
                  {selectedLayerId === layer.id && !layer.locked && (
                    <button
                      type="button"
                      className="text-resize-handle"
                      aria-label="Изменить размер текстового блока"
                      onPointerDown={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        const bounds = event.currentTarget.closest('.story-canvas')?.getBoundingClientRect()
                        if (!bounds) return
                        textDragState.current = { layerId: layer.id, mode: 'resize', pointerX: event.clientX, pointerY: event.clientY, canvasWidth: bounds.width, canvasHeight: bounds.height, transform: { ...layer.transform }, fontSize: layer.fontSize, baseWidth: layer.transform.width, letterSpacing: layer.letterSpacing }
                        event.currentTarget.setPointerCapture(event.pointerId)
                      }}
                      onPointerMove={(event) => {
                        const drag = textDragState.current
                        if (!drag || drag.layerId !== layer.id || drag.mode !== 'resize') return
                        const dx = (event.clientX - drag.pointerX) / drag.canvasWidth * story.canvas.width
                        const dy = (event.clientY - drag.pointerY) / drag.canvasHeight * story.canvas.height
                        drag.pointerX = event.clientX
                        drag.pointerY = event.clientY
                        drag.transform = { ...drag.transform, width: Math.max(story.canvas.width * 0.12, drag.transform.width + dx), height: Math.max(story.canvas.height * 0.04, drag.transform.height + dy) }
                        const transform = drag.transform
                        const scale = transform.width / Math.max(1, drag.baseWidth)
                        const fontSize = Math.max(8, Math.min(500, drag.fontSize * scale))
                        const letterSpacing = drag.letterSpacing * scale
                        setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id && item.type === 'text' ? { ...item, transform, fontSize, letterSpacing } : item) }))
                      }}
                      onPointerUp={() => { textDragState.current = null }}
                      onPointerCancel={() => { textDragState.current = null }}
                    />
                  )}
                </div>
              ))}
              {story.cells && story.cells.length > 1 && getGridBoundaries(story.cells).map((boundary) => (
                <button
                  key={boundary.id}
                  type="button"
                  className={`grid-boundary-handle ${boundary.axis}`}
                  aria-label="Изменить пропорции ячеек"
                  style={boundary.axis === 'vertical'
                    ? { left: `${boundary.position * 100}%`, top: `${boundary.start * 100}%`, height: `${(boundary.end - boundary.start) * 100}%` }
                    : { top: `${boundary.position * 100}%`, left: `${boundary.start * 100}%`, width: `${(boundary.end - boundary.start) * 100}%` }}
                  onPointerDown={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    const bounds = event.currentTarget.closest('.story-canvas')?.getBoundingClientRect()
                    if (!bounds) return
                    const groupStart = boundary.start
                    const groupEnd = boundary.end
                    const firstEdge = boundary.axis === 'vertical' ? boundary.first.x + boundary.first.width : boundary.first.y + boundary.first.height
                    const secondEdge = boundary.axis === 'vertical' ? boundary.second.x : boundary.second.y
                    // Always resize from the low-coordinate side to the high-coordinate side.
                    // Cell array order can reverse at T-junctions in 3- and 5-photo layouts.
                    const lowEdge = Math.min(firstEdge, secondEdge)
                    const highEdge = Math.max(firstEdge, secondEdge)
                    const firstIds = (story.cells ?? []).filter((cell) => {
                      const edge = boundary.axis === 'vertical' ? cell.x + cell.width : cell.y + cell.height
                      const start = boundary.axis === 'vertical' ? cell.y : cell.x
                      const end = start + (boundary.axis === 'vertical' ? cell.height : cell.width)
                      return Math.abs(edge - lowEdge) < 0.002 && Math.min(end, groupEnd) - Math.max(start, groupStart) > 0.001
                    }).map((cell) => cell.id)
                    const secondIds = (story.cells ?? []).filter((cell) => {
                      const edge = boundary.axis === 'vertical' ? cell.x : cell.y
                      const start = boundary.axis === 'vertical' ? cell.y : cell.x
                      const end = start + (boundary.axis === 'vertical' ? cell.height : cell.width)
                      return Math.abs(edge - highEdge) < 0.002 && Math.min(end, groupEnd) - Math.max(start, groupStart) > 0.001
                    }).map((cell) => cell.id)
                    gridDragState.current = { boundary, firstIds, secondIds, pointerX: event.clientX, pointerY: event.clientY, canvasWidth: bounds.width, canvasHeight: bounds.height }
                    event.currentTarget.setPointerCapture(event.pointerId)
                  }}
                  onPointerMove={(event) => {
                    const drag = gridDragState.current
                    if (!drag || drag.boundary.id !== boundary.id) return
                    event.preventDefault()
                    const { axis } = drag.boundary
                    const rawDelta = axis === 'vertical'
                      ? (event.clientX - drag.pointerX) / drag.canvasWidth
                      : (event.clientY - drag.pointerY) / drag.canvasHeight
                    drag.pointerX = event.clientX
                    drag.pointerY = event.clientY
                    setStory((current) => {
                      const cells = current.cells ?? []
                      const firstCells = cells.filter((cell) => drag.firstIds.includes(cell.id))
                      const secondCells = cells.filter((cell) => drag.secondIds.includes(cell.id))
                      const firstSizes = firstCells.map((cell) => axis === 'vertical' ? cell.width : cell.height)
                      const secondSizes = secondCells.map((cell) => axis === 'vertical' ? cell.width : cell.height)
                      const minDelta = Math.max(...firstSizes.map((size) => 0.08 - size), -1)
                      const maxDelta = Math.min(...secondSizes.map((size) => size - 0.08), 1)
                      const delta = Math.max(minDelta, Math.min(maxDelta, rawDelta))
                      return {
                        ...current,
                        updatedAt: new Date().toISOString(),
                        cells: cells.map((cell) => {
                          if (drag.firstIds.includes(cell.id)) {
                            return axis === 'vertical'
                              ? { ...cell, width: cell.width + delta }
                              : { ...cell, height: cell.height + delta }
                          }
                          if (drag.secondIds.includes(cell.id)) {
                            return axis === 'vertical'
                              ? { ...cell, x: cell.x + delta, width: cell.width - delta }
                              : { ...cell, y: cell.y + delta, height: cell.height - delta }
                          }
                          return cell
                        }),
                      }
                    })
                  }}
                  onPointerUp={() => { gridDragState.current = null }}
                  onPointerCancel={() => { gridDragState.current = null }}
                  onLostPointerCapture={() => { gridDragState.current = null }}
                />
              ))}
            </Canvas>
          </div>

          <input ref={fileInput} className="visually-hidden" type="file" accept="image/*" multiple onChange={handlePhotoChange} />

          <section className="tool-dock">
            <nav className="tool-tabs" aria-label="Инструменты редактора">
              {tools.map((tool, index) => (
                <button key={tool} className={activeTool === tool ? 'tool-tab active' : 'tool-tab'} onClick={() => { if (window.matchMedia('(max-width: 700px)').matches) setMobilePanelOpen((open) => activeTool === tool ? !open : true); setActiveTool(tool) }}>
                  <span className="tool-symbol"><EditorIcon name={(['layout', 'image', 'type', 'layers', 'palette'] as const)[index]} size={21} /></span>
                  {tool}
                </button>
              ))}
            </nav>
            <div
              ref={toolPanelRef}
              className={[
                'tool-panel',
                mobilePanelOpen && 'mobile-panel-open',
                panelScroll.hasOverflow && 'mobile-panel-has-scroll',
                panelScroll.hasMore && 'mobile-panel-has-more',
              ].filter(Boolean).join(' ')}
              onScroll={() => {
                const panel = toolPanelRef.current
                if (!panel) return
                const maxScroll = Math.max(0, panel.scrollHeight - panel.clientHeight)
                const hasOverflow = maxScroll > 2
                const thumbHeight = hasOverflow ? Math.max(12, (panel.clientHeight / panel.scrollHeight) * 100) : 100
                setPanelScroll({
                  hasOverflow,
                  hasMore: hasOverflow && panel.scrollTop + panel.clientHeight < panel.scrollHeight - 3,
                  thumbTop: hasOverflow ? (panel.scrollTop / maxScroll) * (100 - thumbHeight) : 0,
                  thumbHeight,
                })
              }}
            >
              {panelScroll.hasOverflow && (
                <span
                  className="tool-panel-scrollbar"
                  aria-hidden="true"
                  style={{ top: `${panelScroll.thumbTop}%`, height: `${panelScroll.thumbHeight}%` }}
                />
              )}
              {activeTool === 'Фото' && (
                <div className="photos-panel">
                  <div className="photos-panel-heading"><div><strong>Фото · {story.layers.filter((layer) => layer.type === 'photo').length} / 6</strong><span>{selectedLayerId ? 'Добавляй, заменяй, поворачивай и удаляй фотографии.' : 'Выбери фотографию на холсте.'}</span></div></div>
                  <div className="photo-actions">
                    <button className="panel-action" disabled={story.layers.filter((layer) => layer.type === 'photo').length >= 6} onClick={() => { photoUploadMode.current = 'add'; fileInput.current?.click() }}><EditorIcon name="plus" size={16} />Добавить</button>
                    <button className="panel-action" disabled={!story.layers.some((layer) => layer.id === selectedLayerId && layer.type === 'photo')} onClick={() => { photoUploadMode.current = 'replace'; fileInput.current?.click() }}><EditorIcon name="image" size={16} />Заменить</button>
                    <button className="panel-action" disabled={!story.layers.some((layer) => layer.id === selectedLayerId && layer.type === 'photo')} onClick={rotateSelectedPhoto}><EditorIcon name="rotate-cw" size={16} />Повернуть</button>
                    <button className="panel-action" disabled={!story.layers.some((layer) => layer.id === selectedLayerId && layer.type === 'photo')} onClick={removeSelectedPhoto}><EditorIcon name="trash" size={16} />Удалить</button>
                  </div>
                </div>
              )}
              {activeTool === 'Макеты' && (
                <div className="layouts-panel">

                  <strong>Макеты · {story.layers.filter((layer) => layer.type === 'photo').length} / 6 фото</strong>
                  <span>{layoutMessage}</span>
                  <div className="layout-controls-row">
                    <div className="layout-category-picker">
                      <label htmlFor="layout-category">Категория</label>
                      <select id="layout-category" className="layout-category-select" value={story.layers.filter((layer) => layer.type === 'photo').length === 1 && layoutCategory === 'overlap' ? 'grids' : layoutCategory} onChange={(event) => setLayoutCategory(event.target.value as typeof layoutCategory)}>
                        <option value="grids">Обычные сетки</option>
                        {story.layers.filter((layer) => layer.type === 'photo').length > 1 && <option value="overlap">С наложением</option>}
                        <option value="geometry">Фигурные рамки</option>
                      </select>
                    </div>
                    <div className="canvas-format-control">
                      <label htmlFor="canvas-format">Формат холста</label>
                      <select id="canvas-format" value={story.canvas.format} onChange={(event) => changeCanvasFormat(event.target.value as CanvasFormat)}>
                        <option value="story">История · 9:16</option>
                        <option value="portrait">Портрет · 4:5</option>
                        <option value="square">Квадрат · 1:1</option>
                      </select>
                    </div>
                  </div>
                  {(() => {
                    const allLayouts = photoLayouts(story.layers.filter((layer) => layer.type === 'photo').length)
                    const activeCategory = story.layers.filter((layer) => layer.type === 'photo').length === 1 && layoutCategory === 'overlap' ? 'grids' : layoutCategory
                    const categoryLayouts = [...allLayouts, ...filmLayoutOptions(story.layers.filter((layer) => layer.type === 'photo').length, story.canvas.width, story.canvas.height)].filter((layout) => {
                      if (activeCategory === 'overlap') return isOverlapLayout(layout.id)
                      if (activeCategory === 'geometry') return layout.id.startsWith('geo-')
                      if (activeCategory === 'grids') return !isOverlapLayout(layout.id) && !layout.id.startsWith('geo-') && !layout.id.startsWith('polaroid-') && !layout.id.startsWith('film-')
                      return false
                    })
                    return categoryLayouts.length > 0 ? (
                  <div className="layout-options">
                    {categoryLayouts.map((layout) => (
                      <button type="button" aria-pressed={selectedLayoutId === layout.id} className={selectedLayoutId === layout.id ? "layout-option selected" : "layout-option"} key={layout.id} onClick={() => applyPhotoLayout(layout.id)}>
                        <span className="layout-preview layout-dynamic" style={layout.id.startsWith('geo-') && ['geo-circle', 'geo-oval'].includes(layout.id) ? { width: '52px', height: '52px', margin: '8px auto' } : undefined}>
                          {layout.cells.map((cell, index) => <i key={index} style={'shape' in cell && cell.shape === 'circle' ? { width: '100%', height: '100%', left: '0', top: '0', transform: 'none', clipPath: 'circle(50% at 50% 50%)', boxSizing: 'border-box' } : 'shape' in cell && cell.shape === 'ellipse' ? { width: '90%', height: '58%', left: '5%', top: '21%', clipPath: 'ellipse(50% 50% at 50% 50%)', boxSizing: 'border-box' } : { width: (cell.width * 100) + '%', height: (cell.height * 100) + '%', left: (cell.x * 100) + '%', top: (cell.y * 100) + '%', clipPath: geometryClipPath('shape' in cell ? cell.shape : undefined), boxShadow: undefined }} />)}
                        </span>
                        <span>{layout.name}</span>
                      </button>
                    ))}
                  </div>
                    ) : (
                      <div className="layout-category-empty">
                        <strong>Категория готовится</strong>
                        <span>{layoutCategory === 'decorative' ? 'Здесь появятся тематические композиции и декоративные элементы.' : 'Для этого количества фотографий пока нет готовых вариантов.'}</span>
                      </div>
                    )
                  })()}
                  {((story.layers.filter((layer) => layer.type === 'photo').length === 1 && layoutCategory === 'overlap' ? 'grids' : layoutCategory) === 'grids' || layoutCategory === 'geometry') && (
                    <div className="grid-frame-control">
                      <div className="grid-frame-palette">
                        <span className="grid-frame-palette-title">Цвет рамки</span>
                        <label className="grid-frame-custom"><input aria-label="Выбрать цвет рамки" type="color" value={gridFrameColor} onChange={(event) => {
                          const color = event.target.value
                          setGridFrameColor(color)
                          setGridFrameEnabled(true)
                          setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), canvas: { ...current.canvas, background: color }, cells: (current.cells ?? []).map((cell) => ({ ...cell, background: color })) }))
                        }} /></label>
                      </div>
                    </div>
                  )}
                  {story.cells && story.cells.length > 1 && <div className="grid-edit-controls"><span>Перетаскивай разделители, чтобы изменить пропорции ячеек.</span></div>}
                  {story.layoutId?.startsWith('geo-') && (() => {
                    const selectedPhoto = story.layers.find((layer): layer is PhotoLayer => layer.type === 'photo' && layer.id === selectedLayerId)
                    const frame = selectedPhoto?.cellId ? story.cells?.find((cell) => cell.id === selectedPhoto.cellId) : undefined
                    if (!frame) return null
                    return (
                      <div className="geometry-frame-controls">
                        <strong>Настройки геометрической рамки</strong>
                        <label>Ширина <b>{Math.round(frame.width * 100)}%</b><input type="range" min="20" max="100" step="1" value={Math.round(frame.width * 100)} onChange={(event) => updateGeometryFrame('width', Number(event.target.value))} /></label>
                        <label>Высота <b>{Math.round(frame.height * 100)}%</b><input type="range" min="20" max="100" step="1" value={Math.round(frame.height * 100)} onChange={(event) => updateGeometryFrame('height', Number(event.target.value))} /></label>
                        <label>По горизонтали <b>{Math.round(frame.x * 100)}%</b><input type="range" min="0" max="100" step="1" value={Math.round(frame.x * 100)} onChange={(event) => updateGeometryFrame('x', Number(event.target.value))} /></label>
                        <label>По вертикали <b>{Math.round(frame.y * 100)}%</b><input type="range" min="0" max="100" step="1" value={Math.round(frame.y * 100)} onChange={(event) => updateGeometryFrame('y', Number(event.target.value))} /></label>
                      </div>
                    )
                  })()}
                  {!story.layoutId?.startsWith('geo-') && story.layers.some((layer) => layer.type === 'photo') && (
                    <div className="layout-spacing-controls">
                      <label>Расстояние <strong>{layoutGap} px</strong><input type="range" min="0" max="48" step="2" value={layoutGap} onChange={(event) => updateLayoutSpacing(Number(event.target.value), layoutPadding, layoutRadius)} /></label>
                      <label>Внешние отступы <strong>{layoutPadding} px</strong><input type="range" min="0" max="80" step="4" value={layoutPadding} onChange={(event) => updateLayoutSpacing(layoutGap, Number(event.target.value), layoutRadius)} /></label>
                      <label>Скругление углов <strong>{layoutRadius} px</strong><input type="range" min="0" max="120" step="4" value={layoutRadius} onChange={(event) => updateLayoutSpacing(layoutGap, layoutPadding, Number(event.target.value))} /></label>
                    </div>
                  )}
                </div>
              )}
              {activeTool === 'Текст' && (
                <div className="text-panel">
                  <div className="photos-panel-heading text-panel-heading"><div><strong>Текст</strong></div></div>
                  {!selectedTextLayer && <p className="text-panel-empty">Добавь текст или выбери текстовый слой на холсте либо во вкладке «Слои».</p>}
                  <div className="text-control-buttons photo-actions text-panel-actions">
                    <button type="button" className="panel-action" onClick={addTextLayer}><EditorIcon name="plus" size={15} />Добавить текст</button>
                    <button type="button" className="panel-action text-delete-action" disabled={!selectedTextLayer} onClick={() => {
                      if (!selectedTextLayer) return
                      const id = selectedTextLayer.id
                      setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.filter((layer) => layer.id !== id) }))
                      setSelectedLayerId(null)
                    }}><EditorIcon name="trash" size={15} />Удалить текст</button>
                  </div>
                  {selectedTextLayer ? (
                    <>
                      <label className="text-control text-control-wide">Текст<textarea ref={textInputRef} rows={2} placeholder="Введите текст" value={selectedTextLayer.text.replace(/^(Твой текст|Мой текст)/, '')} onChange={(event) => updateSelectedText({ text: event.target.value.replace(/^(Твой текст|Мой текст)/, '') })} /></label>
                      
                      <div className="text-control-grid">
                        <label className="text-control">Шрифт<select value={selectedTextLayer.fontFamily} onChange={(event) => updateSelectedText({ fontFamily: event.target.value })}>
                          <option value="Manrope" style={{ fontFamily: 'Manrope' }}>Manrope</option><option value="Playfair Display" style={{ fontFamily: 'Playfair Display' }}>Playfair Display</option><option value="Cormorant Garamond" style={{ fontFamily: 'Cormorant Garamond' }}>Cormorant Garamond</option><option value="Lora" style={{ fontFamily: 'Lora' }}>Lora</option><option value="Prata" style={{ fontFamily: 'Prata' }}>Prata</option><option value="Bad Script" style={{ fontFamily: 'Bad Script' }}>Bad Script</option><option value="Caveat" style={{ fontFamily: 'Caveat' }}>Caveat</option><option value="Great Vibes" style={{ fontFamily: 'Great Vibes' }}>Great Vibes</option><option value="Lobster" style={{ fontFamily: 'Lobster' }}>Lobster</option><option value="Marck Script" style={{ fontFamily: 'Marck Script' }}>Marck Script</option><option value="Neucha" style={{ fontFamily: 'Neucha' }}>Neucha</option><option value="Pacifico" style={{ fontFamily: 'Pacifico' }}>Pacifico</option><option value="Pangolin" style={{ fontFamily: 'Pangolin' }}>Pangolin</option><option value="Comfortaa" style={{ fontFamily: 'Comfortaa' }}>Comfortaa</option><option value="DM Sans" style={{ fontFamily: 'DM Sans' }}>DM Sans</option><option value="Montserrat" style={{ fontFamily: 'Montserrat' }}>Montserrat</option><option value="Oswald" style={{ fontFamily: 'Oswald' }}>Oswald</option><option value="Unbounded" style={{ fontFamily: 'Unbounded' }}>Unbounded</option><option value="Georgia" style={{ fontFamily: 'Georgia' }}>Georgia</option><option value="Arial" style={{ fontFamily: 'Arial' }}>Arial</option><option value="Courier New" style={{ fontFamily: 'Courier New' }}>Courier New</option>
                        </select></label>
                        <label className="text-control">Размер · px<input type="range" min="8" max="320" step="1" value={Math.min(320, selectedTextLayer.fontSize)} onChange={(event) => updateSelectedText({ fontSize: Number(event.target.value) })} /></label>
                        
                      </div>
                      
                      <div className="text-control-grid text-color-row">
                        <label className="text-control">Цвет<input type="color" value={selectedTextLayer.color} onChange={(event) => updateSelectedText({ color: event.target.value })} /></label>
                        <label className="text-control">Прозрачность · %<input type="range" min="0" max="100" value={Math.round((selectedTextLayer.transform.opacity ?? 1) * 100)} onChange={(event) => updateSelectedText({ transform: { ...selectedTextLayer.transform, opacity: Number(event.target.value) / 100 } })} /></label>
                      </div>
                      <div className="text-style-heading">Начертание</div>
                      <div className="text-control-buttons text-style-buttons" role="group" aria-label="Начертание текста">
                        <button type="button" className={((selectedTextLayer.fontWeight ?? 400) >= 600 ? 'text-toggle active' : 'text-toggle')} aria-pressed={(selectedTextLayer.fontWeight ?? 400) >= 600} disabled={!["Caveat", "Comfortaa", "Cormorant Garamond", "DM Sans", "Lora", "Manrope", "Montserrat", "Oswald", "Unbounded", "Georgia", "Arial", "Courier New"].includes(selectedTextLayer.fontFamily)} title={["Caveat", "Comfortaa", "Cormorant Garamond", "DM Sans", "Lora", "Manrope", "Montserrat", "Oswald", "Unbounded", "Georgia", "Arial", "Courier New"].includes(selectedTextLayer.fontFamily) ? "Жирное начертание доступно" : "Этот шрифт не поддерживает жирное начертание"} onClick={() => updateSelectedText({ fontWeight: (selectedTextLayer.fontWeight ?? 400) >= 600 ? 400 : 700 })}><strong>Жирный</strong></button>
                        <button type="button" className={selectedTextLayer.italic ? 'text-toggle active' : 'text-toggle'} aria-pressed={Boolean(selectedTextLayer.italic)} disabled={!["Georgia", "Arial", "Courier New"].includes(selectedTextLayer.fontFamily)} title={["Georgia", "Arial", "Courier New"].includes(selectedTextLayer.fontFamily) ? "Курсив доступен" : "Для этого шрифта курсив недоступен"} onClick={() => updateSelectedText({ italic: !selectedTextLayer.italic })}><em>Курсив</em></button>
                        <button type="button" className={selectedTextLayer.underline ? 'text-toggle active' : 'text-toggle'} aria-pressed={Boolean(selectedTextLayer.underline)} onClick={() => updateSelectedText({ underline: !selectedTextLayer.underline })}><u>Подчёркивание</u></button>
                        <button type="button" className={selectedTextLayer.strikethrough ? 'text-toggle active' : 'text-toggle'} aria-pressed={Boolean(selectedTextLayer.strikethrough)} onClick={() => updateSelectedText({ strikethrough: !selectedTextLayer.strikethrough })}><s>Зачёркивание</s></button>
                      </div>
                      <label className="text-control text-control-wide">Межстрочный интервал · {(selectedTextLayer.lineHeight > 0 ? Math.max(1, selectedTextLayer.lineHeight) : 1.2).toFixed(2)}<input type="range" min="1" max="2.2" step="0.05" value={selectedTextLayer.lineHeight > 0 ? Math.max(1, selectedTextLayer.lineHeight) : 1.2} onChange={(event) => updateSelectedText({ lineHeight: Number(event.target.value) })} /></label>
                      <label className="text-control text-control-wide">Расстояние между буквами · {selectedTextLayer.letterSpacing} px<input type="range" min="-4" max="20" step="0.5" value={selectedTextLayer.letterSpacing} onChange={(event) => updateSelectedText({ letterSpacing: Number(event.target.value) })} /></label>
                      <div className="text-control-grid">
                        <label className="text-control">Поворот · °<input type="number" min="-180" max="180" value={Math.round(selectedTextLayer.transform.rotation)} onChange={(event) => updateSelectedText({ transform: { ...selectedTextLayer.transform, rotation: Math.max(-180, Math.min(180, Number(event.target.value) || 0)) } })} /></label>
                        <label className="text-control">Прозрачность · %<input type="range" min="0" max="100" value={Math.round((1 - selectedTextLayer.transform.opacity) * 100)} onChange={(event) => updateSelectedText({ transform: { ...selectedTextLayer.transform, opacity: 1 - Number(event.target.value) / 100 } })} /></label>
                      </div>
                      <div className="text-control-grid">
                        <label className="text-control">Положение X · px<input type="number" value={Math.round(selectedTextLayer.transform.x)} onChange={(event) => updateSelectedText({ transform: { ...selectedTextLayer.transform, x: Number(event.target.value) || 0 } })} /></label>
                        <label className="text-control">Положение Y · px<input type="number" value={Math.round(selectedTextLayer.transform.y)} onChange={(event) => updateSelectedText({ transform: { ...selectedTextLayer.transform, y: Number(event.target.value) || 0 } })} /></label>
                      </div>
                      <label className="text-check"><input type="checkbox" checked={Boolean(selectedTextLayer.background)} onChange={(event) => updateSelectedText({ background: event.target.checked ? '#fff4e8' : null })} />Подложка</label>
                      {selectedTextLayer.background && <>
                        <div className="text-control-grid"><label className="text-control">Цвет подложки<input type="color" value={selectedTextLayer.background} onChange={(event) => updateSelectedText({ background: event.target.value })} /></label><label className="text-control">Прозрачность · %<input type="range" min="0" max="100" value={Math.round((selectedTextLayer.backgroundOpacity ?? 1) * 100)} onChange={(event) => updateSelectedText({ backgroundOpacity: Number(event.target.value) / 100 })} /></label></div>
                        <label className="text-control text-control-wide">Внутренний отступ · {selectedTextLayer.padding ?? 8} px<input type="range" min="0" max="80" value={selectedTextLayer.padding ?? 8} onChange={(event) => updateSelectedText({ padding: Number(event.target.value) })} /></label>
                      </>}
                      <div className="text-control-grid">
                        <label className="text-control">Цвет обводки<input type="color" value={selectedTextLayer.strokeColor || '#ffffff'} onChange={(event) => updateSelectedText({ strokeColor: event.target.value })} /></label>
                        <label className="text-control">Прозрачность обводки · %<input type="range" min="0" max="100" value={Math.round((selectedTextLayer.strokeOpacity ?? 1) * 100)} onChange={(event) => updateSelectedText({ strokeOpacity: Number(event.target.value) / 100 })} /></label>
                      </div>
                      <div className="text-control-grid">
                        <label className="text-control">Толщина обводки · px<input type="number" min="0" max="20" value={selectedTextLayer.strokeWidth ?? 0} onChange={(event) => updateSelectedText({ strokeWidth: Math.max(0, Math.min(20, Number(event.target.value) || 0)) })} /></label>
                      </div>
                      <div className="text-control-grid">
                        <label className="text-control">Цвет тени<input type="color" value={selectedTextLayer.shadowColor || '#000000'} onChange={(event) => updateSelectedText({ shadowColor: event.target.value })} /></label>
                        <label className="text-control">Прозрачность тени · %<input type="range" min="0" max="100" value={Math.round((selectedTextLayer.shadowOpacity ?? 1) * 100)} onChange={(event) => updateSelectedText({ shadowOpacity: Number(event.target.value) / 100 })} /></label>
                      </div>
                      <div className="text-control-grid">
                        <label className="text-control">Размытие · px<input type="number" min="0" max="80" value={selectedTextLayer.shadowBlur ?? 0} onChange={(event) => updateSelectedText({ shadowBlur: Math.max(0, Math.min(80, Number(event.target.value) || 0)) })} /></label>
                        <label className="text-control">Смещение X<input type="number" min="-100" max="100" value={selectedTextLayer.shadowX ?? 0} onChange={(event) => updateSelectedText({ shadowX: Number(event.target.value) || 0 })} /></label>
                        <label className="text-control">Смещение Y<input type="number" min="-100" max="100" value={selectedTextLayer.shadowY ?? 0} onChange={(event) => updateSelectedText({ shadowY: Number(event.target.value) || 0 })} /></label>
                      </div>
                      
                    </>
                  ) : null}
                </div>
              )}
              {activeTool === 'Слои' && (
                <div className="layers-panel-list">
                  <strong>Слои · {story.layers.length}</strong>
                  <p className="layers-help">Нажми на название, чтобы выбрать слой. Глаз показывает или скрывает его, стрелки меняют порядок, замок блокирует перемещение и редактирование, корзина удаляет слой.</p>
                  {story.layers.length === 0
                    ? <span>Пока нет объектов на холсте.</span>
                    : story.layers.map((layer, index) => (
                      <div key={layer.id} className={selectedLayerId === layer.id ? 'layer-row selected' : 'layer-row'}>
                        <button className="layer-name" onClick={() => { setSelectedLayerId(layer.id); userSelectedPhotoId.current = layer.type === 'photo' ? layer.id : null }} type="button">
                          {layer.name}{layer.locked ? ' · 🔒' : ''}
                        </button>
                        <div className="layer-actions">
                          <button className="layer-control" type="button" aria-label={layer.visible ? 'Скрыть слой' : 'Показать слой'} title={layer.visible ? 'Скрыть' : 'Показать'} onClick={() => setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id ? { ...item, visible: !item.visible } : item) }))}>{<EditorIcon name={layer.visible ? 'eye' : 'eye-off'} size={16} />}</button>
                          <button className="layer-control" type="button" aria-label="Переместить слой выше" title="Выше" disabled={index === story.layers.length - 1} onClick={() => moveLayer(layer.id, 'up')}><EditorIcon name="chevron-up" size={16} /></button>
                          <button className="layer-control" type="button" aria-label="Переместить слой ниже" title="Ниже" disabled={index === 0} onClick={() => moveLayer(layer.id, 'down')}><EditorIcon name="chevron-down" size={16} /></button>
                          <button className="layer-control" type="button" aria-label={layer.locked ? 'Разблокировать слой' : 'Заблокировать слой'} title={layer.locked ? 'Разблокировать' : 'Заблокировать'} onClick={() => setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id ? { ...item, locked: !item.locked } : item) }))}>{<EditorIcon name={layer.locked ? 'lock' : 'unlock'} size={16} />}</button>
                          <button className="layer-control delete" type="button" aria-label="Удалить слой" title="Удалить" onClick={() => { if (layer.type === 'photo') setPendingPhotoDeleteId(layer.id); else { setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.filter((item) => item.id !== layer.id) })); if (selectedLayerId === layer.id) setSelectedLayerId(null) } }}><EditorIcon name="trash" size={16} /></button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
              {activeTool === 'Фильтры' && (
                <div className="filters-panel">
                  <div className="filters-panel-heading">
                    <strong>Фильтры и цветокоррекция</strong>
                    <span>Обработка фотографий не меняет цвет рамок и свободного пространства холста.</span>
                  </div>
                  {photoLayers.length === 0 ? (
                    <p className="filters-empty">Сначала добавь фотографию, затем можно будет настроить её цвет.</p>
                  ) : (
                    <>
                      <label className="filter-target-control">
                        <input type="checkbox" checked={photoLayers.length === 1 || applyFiltersToAll} disabled={photoLayers.length === 1} onChange={(event) => setApplyFiltersToAll(event.target.checked)} />
                        <span>Применить ко всем фото</span>
                      </label>
                      {photoLayers.length > 1 && !applyFiltersToAll && !selectedPhotoLayer && <p className="filters-hint">Выбери фотографию на холсте или в разделе «Слои».</p>}
                      <label className="filter-control filter-preset-select">Готовый фильтр
                        <select
                          value={selectedFilterPreset}
                          disabled={photoLayers.length > 1 && !applyFiltersToAll && !selectedPhotoLayer}
                          onChange={(event) => {
                            const preset = event.target.value
                            setSelectedFilterPreset(preset)
                            if (preset && PHOTO_FILTER_PRESETS[preset]) updatePhotoFilters(PHOTO_FILTER_PRESETS[preset], true)
                          }}
                        >
                          <option value="custom" disabled>Свои настройки</option>
                          <option value="original">Оригинал</option>
                          <option value="soft">Мягкий</option>
                          <option value="warm">Тёплый</option>
                          <option value="cool">Холодный</option>
                          <option value="vintage">Винтаж</option>
                          <option value="film">Плёночный</option>
                          <option value="pastel">Пастельный</option>
                          <option value="matte">Матовый</option>
                          <option value="cinematic">Кинематографичный</option>
                          <option value="bw">Чёрно-белый</option>
                          <option value="sepia">Сепия</option>
                          <option value="vivid">Яркий</option>
                          <option value="rose">Розовый тон</option>
                          <option value="golden">Золотой час</option>
                          <option value="frost">Морозный</option>
                          <option value="dramatic">Драматичный</option>
                          <option value="fadedFilm">Выцветшая плёнка</option>
                          <option value="night">Ночной</option>
                          <option value="negative">Негатив</option>
                        </select>
                      </label>
                      <div className="filters-controls">
                        <section className="filter-group">
                          <strong className="filter-group-title">Свет и тон</strong>
                          <div className="filter-group-controls">
<label className="filter-control">Яркость · {activePhotoFilters.brightness}%
                          <input type="range" min="50" max="150" value={activePhotoFilters.brightness} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ brightness: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Экспозиция · {activePhotoFilters.exposure > 0 ? '+' : ''}{activePhotoFilters.exposure}
                          <input type="range" min="-100" max="100" value={activePhotoFilters.exposure} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ exposure: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Контраст · {activePhotoFilters.contrast}%
                          <input type="range" min="50" max="150" value={activePhotoFilters.contrast} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ contrast: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Светлые участки · {activePhotoFilters.highlights > 0 ? '+' : ''}{activePhotoFilters.highlights}
                          <input type="range" min="-100" max="100" value={activePhotoFilters.highlights} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ highlights: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Тени · {activePhotoFilters.shadows > 0 ? '+' : ''}{activePhotoFilters.shadows}
                          <input type="range" min="-100" max="100" value={activePhotoFilters.shadows} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ shadows: Number(event.target.value) }) }} />
                        </label>
                          </div>
                        </section>
                        <section className="filter-group">
                          <strong className="filter-group-title">Цвет</strong>
                          <div className="filter-group-controls">
<label className="filter-control">Насыщенность · {activePhotoFilters.saturation}%
                          <input type="range" min="0" max="180" value={activePhotoFilters.saturation} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ saturation: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Температура · {activePhotoFilters.temperature > 0 ? '+' : ''}{activePhotoFilters.temperature}
                          <input type="range" min="-100" max="100" value={activePhotoFilters.temperature} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ temperature: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Оттенок · {activePhotoFilters.hue}°
                          <input type="range" min="-180" max="180" value={activePhotoFilters.hue} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ hue: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Сепия · {activePhotoFilters.sepia}%
                          <input type="range" min="0" max="100" value={activePhotoFilters.sepia} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ sepia: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Чёрно-белый · {activePhotoFilters.grayscale}%
                          <input type="range" min="0" max="100" value={activePhotoFilters.grayscale} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ grayscale: Number(event.target.value) }) }} />
                        </label>
                          </div>
                        </section>
                        <section className="filter-group">
                          <strong className="filter-group-title">Детали и эффекты</strong>
                          <div className="filter-group-controls">
<label className="filter-control">Чёткость · {activePhotoFilters.clarity > 0 ? '+' : ''}{activePhotoFilters.clarity}
                          <input type="range" min="-100" max="100" value={activePhotoFilters.clarity} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ clarity: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Выцветание · {activePhotoFilters.fade}%
                          <input type="range" min="0" max="100" value={activePhotoFilters.fade} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ fade: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Мягкость · {activePhotoFilters.blur.toFixed(1)}
                          <input type="range" min="0" max="30" value={activePhotoFilters.blur} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ blur: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Негатив · {activePhotoFilters.invert}%
                          <input type="range" min="0" max="100" value={activePhotoFilters.invert} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ invert: Number(event.target.value) }) }} />
                        </label>
<label className="filter-control">Непрозрачность фото · {activePhotoFilters.opacity}%
                          <input type="range" min="10" max="100" value={activePhotoFilters.opacity} disabled={!applyFiltersToAll && !selectedPhotoLayer} onChange={(event) => { setSelectedFilterPreset('custom'); updatePhotoFilters({ opacity: Number(event.target.value) }) }} />
                        </label>
                          </div>
                        </section>
                      </div>
                      <button type="button" className="panel-action filters-reset" disabled={!applyFiltersToAll && !selectedPhotoLayer} onClick={() => { setSelectedFilterPreset('original'); updatePhotoFilters(DEFAULT_PHOTO_FILTERS, true) }}>Сбросить коррекцию</button>
                    </>
                  )}
                </div>
              )}
              {mobilePanelOpen && panelScroll.hasMore && (
                <button
                  type="button"
                  className="tool-panel-scroll-button"
                  onClick={() => {
                    const panel = toolPanelRef.current
                    if (panel) panel.scrollTo({ top: panel.scrollHeight, behavior: 'smooth' })
                  }}
                >
                  ↓ Прокрутить вниз
                </button>
              )}
            </div>
          </section>
        </div>
      </main>
    )
  }

  return (
    <main className={`home${installHint && !installHintDismissed ? " home--install-hint" : ""}`}>
      {storageError && <div className="storage-error" role="status">{storageError}<button type="button" onClick={() => setStorageError(null)} aria-label="Закрыть сообщение">×</button></div>}
      <header className="topbar">
        <a className="brand" href="./" aria-label="Stories Studio">
          <img src="./favicon.svg" alt="" />
          <span>Stories Studio</span>
        </a>
        <span className="edition">YOUR CREATIVE SPACE</span>
      </header>

      {installHint && !installHintDismissed && (
        <aside
          className={[`install-hint`, isSafariInstallHint && 'install-hint-ios', installHintExiting && 'install-hint-exiting'].filter(Boolean).join(' ')}
          aria-label="Как добавить Stories Studio на главный экран"
          onAnimationEnd={(event) => {
            if (installHintExiting && event.animationName === 'install-hint-slide-right') setInstallHintDismissed(true)
          }}
        >
          <div className="install-hint-copy">
            <strong>{isSafariInstallHint ? 'Как установить Stories Studio' : 'Stories Studio всегда под рукой'}</strong>
            {isSafariInstallHint ? (
              <div className="install-ios-instructions">
                <p>1. Нажми кнопку <span className="install-ios-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>Поделиться</span> в нижней панели Safari.</p>
                <p>2. В открывшемся меню выбери кнопку <span className="install-ios-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M12 8v8m-4-4h8" /></svg>Добавить на экран Домой</span>.</p>
                <p>3. Нажми <strong>«Добавить»</strong> в правом верхнем углу.</p>
              </div>
            ) : <span>{installHint}</span>}
          </div>
          <button type="button" className="install-hint-close" aria-label="Закрыть подсказку" onClick={() => setInstallHintExiting(true)}>×</button>
        </aside>
      )}

      <section className="welcome">
        <p className="eyebrow">A LITTLE SPACE FOR YOUR STORIES</p>
        <h1>Every moment<br /><em>has a story.</em></h1>
        <p className="intro">Создавай истории, которые хочется сохранить.</p>
        <button className="create-button" onClick={() => fileInput.current?.click()}>
          <svg className="upload-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 15.5v3A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-3" />
          </svg>
          Добавить фотографии
        </button>
        <p className="upload-note">Не более 6*</p>
      </section>

      <aside className="home-moodboard" aria-label="Декоративный фотоколлаж">
        <div className="moodboard-palette" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="moodboard-photo moodboard-photo-main"><span className="photo-shape photo-shape-sun" /><span className="photo-shape photo-shape-hill" /></div>
        <div className="moodboard-photo moodboard-photo-small" />
        <span className="moodboard-tape moodboard-tape-one" />
        <span className="moodboard-tape moodboard-tape-two" />
      </aside>

      <section className="section projects-section">
        <div className="section-heading">
          <div><p className="eyebrow">YOUR WORKSPACE</p><h2>Мои проекты</h2></div>
        </div>
        {savedProjects.length === 0 ? (
          <div className="empty-projects"><span className="empty-mark">✳</span><p>Здесь появятся твои истории</p><span>Создай первую композицию, чтобы начать.</span></div>
        ) : (
          <div className="saved-projects-dropdown">
            <label htmlFor="saved-project-select">Открыть сохранённый проект</label>
            <select id="saved-project-select" className="saved-project-select" value="" onChange={(event) => {
              const projectId = event.target.value
              if (projectId) void openSavedProject(projectId)
            }}>
              <option value="" disabled hidden>Выбери проект...</option>
              {savedProjects.map((project) => (
                <option key={project.id} value={project.id}>
                  {(project.name || 'Без названия') + ' · ' + formatProjectDate(project.updatedAt || project.createdAt)}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      <input ref={fileInput} className="visually-hidden" type="file" accept="image/*" multiple onChange={handlePhotoChange} />
      <footer className="footer"><span>© 2026 Stories Studio</span><span className="footer-credit">by marinamaidon</span></footer>
    </main>
  )
}
