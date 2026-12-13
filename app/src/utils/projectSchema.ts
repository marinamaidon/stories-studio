import type { PhotoItem, StyleId, TextOverlay } from '../editorConfig'
import type { TemplateId } from './gridComposition'

export const CURRENT_PROJECT_SCHEMA_VERSION = 2 as const
const LEGACY_PROJECT_SCHEMA_VERSION = 1 as const

export type StickerItem = {
  id: number
  value: string
  x: number
  y: number
  size: number
  rotation: number
}

export type SavedProject = {
  schemaVersion: typeof CURRENT_PROJECT_SCHEMA_VERSION
  photos: Array<Omit<PhotoItem, 'url'>>
  selectedPhotoId: number | null
  selectedStyle: StyleId | null
  filterIntensity: number
  filterMode: 'all' | 'selected'
  layout: 'free' | 'grid' | 'stack'
  photoGap: number
  template: TemplateId
  frame: 'none' | 'double' | 'square' | 'rounded' | 'polaroid'
  frameMode: 'all' | 'selected'
  framePanelMode: 'canvas' | 'all' | 'selected'
  frameColor: string
  frameInnerColor: string
  frameThickness: number
  canvasFrame: 'none' | 'double' | 'square' | 'rounded' | 'polaroid'
  canvasFrameColor: string
  canvasFrameInnerColor: string
  canvasFrameThickness: number
  canvasFrameInset: number
  clearOutsideFrame: boolean
  polaroidStyle: 'classic' | 'wide' | 'compact'
  textOverlay: TextOverlay | null
  stickers: StickerItem[]
  brightness: number
  blur: number
  contrast: number
  saturation: number
  temperature: number
  tint: number
  fade: number
  highlights: number
  shadows: number
  vignette: number
  grain: number
  sharpness: number
  denoise: number
  hslHue: number
  hslSaturation: number
  hslLightness: number
  curveShadows: number
  curveMidtones: number
  curveHighlights: number
}

export type ProjectReadResult = {
  project: SavedProject
  sourceVersion: number
  warnings: string[]
}

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function enumValue<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T
function enumValue<T extends string>(value: unknown, allowed: readonly T[], fallback: null): T | null
function enumValue<T extends string>(value: unknown, allowed: readonly T[], fallback: T | null): T | null {
  return typeof value === 'string' && allowed.includes(value as T) ? value as T : fallback
}

const frameStyles = ['none', 'double', 'square', 'rounded', 'polaroid'] as const
const styleIds: readonly StyleId[] = ['editorial', 'film', 'minimal', 'scrapbook', 'art', 'colorful', 'iphone15', 'kodak', 'fuji']
const templates: readonly TemplateId[] = ['classic', 'focus', 'editorial']

function normalizePhoto(value: unknown): Omit<PhotoItem, 'url'> | null {
  if (!isRecord(value) || !Number.isFinite(value.id) || typeof value.blob === 'undefined' || !(value.blob instanceof Blob)) return null

  const crop = isRecord(value.cropPositions) ? value.cropPositions : {}
  const point = (key: 'grid' | 'stack' | 'free') => {
    const saved = isRecord(crop[key]) ? crop[key] : {}
    return { x: finiteNumber(saved.x, 0), y: finiteNumber(saved.y, 0) }
  }
  const filterStyle = value.filterStyle === null ? null : enumValue(value.filterStyle, styleIds, null)

  return {
    id: finiteNumber(value.id, 0),
    blob: value.blob,
    name: typeof value.name === 'string' ? value.name : 'photo',
    rotation: finiteNumber(value.rotation, 0),
    scale: finiteNumber(value.scale, 1),
    layerOrder: finiteNumber(value.layerOrder, 0),
    cropPositions: { grid: point('grid'), stack: point('stack'), free: point('free') },
    freeX: finiteNumber(value.freeX, 50),
    freeY: finiteNumber(value.freeY, 50),
    width: finiteNumber(value.width, 300),
    height: finiteNumber(value.height, 400),
    frameStyle: enumValue(value.frameStyle, frameStyles, 'none'),
    frameColor: typeof value.frameColor === 'string' ? value.frameColor : '#ffffff',
    frameInnerColor: typeof value.frameInnerColor === 'string' ? value.frameInnerColor : '#8d7562',
    frameThickness: finiteNumber(value.frameThickness, 14),
    filterStyle,
    filterIntensity: finiteNumber(value.filterIntensity, 70),
  }
}

function normalizeText(value: unknown): TextOverlay | null {
  if (!isRecord(value) || typeof value.value !== 'string') return null
  return {
    value: value.value,
    font: typeof value.font === 'string' ? value.font : 'Georgia, serif',
    size: finiteNumber(value.size, 32),
    color: typeof value.color === 'string' ? value.color : '#ffffff',
    opacity: finiteNumber(value.opacity, 1),
    outlineColor: typeof value.outlineColor === 'string' ? value.outlineColor : '#000000',
    outlineWidth: finiteNumber(value.outlineWidth, 0),
    x: finiteNumber(value.x, 50),
    y: finiteNumber(value.y, 50),
    align: enumValue(value.align, ['left', 'center', 'right'] as const, 'center'),
  }
}

function normalizeStickers(value: unknown): StickerItem[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!isRecord(item) || typeof item.value !== 'string' || !Number.isFinite(item.id)) return []
    return [{
      id: finiteNumber(item.id, 0),
      value: item.value,
      x: finiteNumber(item.x, 50),
      y: finiteNumber(item.y, 50),
      size: finiteNumber(item.size, 54),
      rotation: finiteNumber(item.rotation, 0),
    }]
  })
}

/**
 * Reads both legacy projects without schemaVersion (version 1) and current projects.
 * This function only creates a normalized in-memory object; it never writes to IndexedDB.
 */
export function normalizeSavedProject(value: unknown): ProjectReadResult {
  if (!isRecord(value)) throw new Error('Файл проекта повреждён: неверная структура данных.')
  const sourceVersion = value.schemaVersion === undefined ? LEGACY_PROJECT_SCHEMA_VERSION : value.schemaVersion
  if (typeof sourceVersion !== 'number' || !Number.isInteger(sourceVersion) || sourceVersion < 1) {
    throw new Error('Не удалось определить версию проекта.')
  }
  if (sourceVersion > CURRENT_PROJECT_SCHEMA_VERSION) {
    throw new Error('Этот проект создан в более новой версии Stories Studio. Обновите приложение.')
  }
  if (!Array.isArray(value.photos)) throw new Error('В проекте отсутствует список фотографий.')

  const warnings: string[] = []
  const photos = value.photos.map(normalizePhoto).filter((photo): photo is Omit<PhotoItem, 'url'> => photo !== null)
  if (photos.length !== value.photos.length) warnings.push('Некоторые фотографии не удалось прочитать. Остальные данные проекта сохранены.')
  if (photos.length === 0) throw new Error('В проекте не осталось доступных фотографий. Исходный проект не изменён.')

  const photoIds = new Set(photos.map((photo) => photo.id))
  const selectedPhotoId = typeof value.selectedPhotoId === 'number' && photoIds.has(value.selectedPhotoId)
    ? value.selectedPhotoId
    : photos[0].id

  const project: SavedProject = {
    schemaVersion: CURRENT_PROJECT_SCHEMA_VERSION,
    photos,
    selectedPhotoId,
    selectedStyle: value.selectedStyle === null ? null : enumValue(value.selectedStyle, styleIds, null),
    filterIntensity: finiteNumber(value.filterIntensity, 70),
    filterMode: enumValue(value.filterMode, ['all', 'selected'] as const, 'all'),
    layout: enumValue(value.layout, ['free', 'grid', 'stack'] as const, 'grid'),
    photoGap: finiteNumber(value.photoGap, 10),
    template: enumValue(value.template, templates, 'classic'),
    frame: enumValue(value.frame, frameStyles, 'none'),
    frameMode: enumValue(value.frameMode, ['all', 'selected'] as const, 'all'),
    framePanelMode: enumValue(value.framePanelMode, ['canvas', 'all', 'selected'] as const, 'canvas'),
    frameColor: typeof value.frameColor === 'string' ? value.frameColor : '#ffffff',
    frameInnerColor: typeof value.frameInnerColor === 'string' ? value.frameInnerColor : '#8d7562',
    frameThickness: finiteNumber(value.frameThickness, 14),
    canvasFrame: enumValue(value.canvasFrame, frameStyles, 'none'),
    canvasFrameColor: typeof value.canvasFrameColor === 'string' ? value.canvasFrameColor : '#ffffff',
    canvasFrameInnerColor: typeof value.canvasFrameInnerColor === 'string' ? value.canvasFrameInnerColor : '#8d7562',
    canvasFrameThickness: finiteNumber(value.canvasFrameThickness, 18),
    canvasFrameInset: finiteNumber(value.canvasFrameInset, 0),
    clearOutsideFrame: typeof value.clearOutsideFrame === 'boolean' ? value.clearOutsideFrame : false,
    polaroidStyle: enumValue(value.polaroidStyle, ['classic', 'wide', 'compact'] as const, 'classic'),
    textOverlay: normalizeText(value.textOverlay),
    stickers: normalizeStickers(value.stickers),
    brightness: finiteNumber(value.brightness, 100),
    blur: finiteNumber(value.blur, 0),
    contrast: finiteNumber(value.contrast, 100),
    saturation: finiteNumber(value.saturation, 100),
    temperature: finiteNumber(value.temperature, 0),
    tint: finiteNumber(value.tint, 0),
    fade: finiteNumber(value.fade, 0),
    highlights: finiteNumber(value.highlights, 0),
    shadows: finiteNumber(value.shadows, 0),
    vignette: finiteNumber(value.vignette, 0),
    grain: finiteNumber(value.grain, 0),
    sharpness: finiteNumber(value.sharpness, 0),
    denoise: finiteNumber(value.denoise, 0),
    hslHue: finiteNumber(value.hslHue, 0),
    hslSaturation: finiteNumber(value.hslSaturation, 0),
    hslLightness: finiteNumber(value.hslLightness, 0),
    curveShadows: finiteNumber(value.curveShadows, 0),
    curveMidtones: finiteNumber(value.curveMidtones, 0),
    curveHighlights: finiteNumber(value.curveHighlights, 0),
  }

  return { project, sourceVersion, warnings }
}
