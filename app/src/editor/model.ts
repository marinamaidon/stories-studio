export type CanvasFormat = 'story' | 'portrait' | 'square'

export const FRAME_BACKGROUND = '#ffffff'

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export interface CanvasSettings {
  format: CanvasFormat
  width: number
  height: number
  background: string
}

export interface CanvasCell {
  id: string
  name: string
  // Положение и размер относительно холста: значения от 0 до 1.
  x: number
  y: number
  width: number
  height: number
  shape: 'rectangle' | 'circle' | 'ellipse' | 'diamond' | 'hexagon' | 'octagon' | 'blob' | 'flower' | 'trapezoid' | 'capsule' | 'arch'
  cornerRadius: number
  background: string
}

export interface LayerTransform {
  x: number
  y: number
  width: number
  height: number
  rotation: number
  opacity: number
}

export interface BaseLayer {
  id: string
  name: string
  visible: boolean
  locked: boolean
  transform: LayerTransform
}

export interface PhotoFilterSettings {
  brightness: number
  contrast: number
  saturation: number
  temperature: number
  sepia: number
  grayscale: number
  exposure: number
  hue: number
  highlights: number
  shadows: number
  clarity: number
  fade: number
  blur: number
  invert: number
  opacity: number
}

export interface PhotoLayer extends BaseLayer {
  type: 'photo'
  assetId: string
  fit: 'cover' | 'contain'
  cropX?: number
  cropY?: number
  zoom?: number
  panX?: number
  panY?: number
  imageRotation?: number
  filters?: PhotoFilterSettings
  // Независимый размер рамки фотографии внутри сетки.
  frameOverride?: LayerTransform
  // Не задано — фотография свободно размещена на холсте.
  cellId?: string
}

export interface TextLayer extends BaseLayer {
  type: 'text'
  text: string
  fontFamily: string
  fontSize: number
  color: string
  align: 'left' | 'center' | 'right'
  lineHeight: number
  letterSpacing: number
  background: string | null
  backgroundOpacity?: number
  padding?: number
  fontWeight?: number
  italic?: boolean
  underline?: boolean
  strikethrough?: boolean
  strokeColor?: string
  strokeOpacity?: number
  strokeWidth?: number
  shadowColor?: string
  shadowOpacity?: number
  shadowBlur?: number
  shadowX?: number
  shadowY?: number
}

export interface StickerLayer extends BaseLayer {
  type: 'sticker'
  assetId: string
}

export interface ShapeLayer extends BaseLayer {
  type: 'shape'
  shape: 'rectangle' | 'ellipse' | 'line'
  fill: string
  stroke: string
  strokeWidth: number
}

export type EditorLayer = PhotoLayer | TextLayer | StickerLayer | ShapeLayer

export interface StoryEditorSettings {
  layoutGap: number
  layoutPadding: number
  layoutRadius: number
  gridFrameEnabled: boolean
  gridFrameColor: string
  applyFiltersToAll: boolean
  selectedFilterPreset: string
  selectedLayoutId: string | null
}

export interface StoryDocument {
  schemaVersion: 1
  id: string
  name: string
  createdAt: string
  updatedAt: string
  canvas: CanvasSettings
  // Необязательные поля сохраняют совместимость со старыми документами.
  layoutId?: string
  cells?: CanvasCell[]
  // Настройки панелей редактора, которые должны восстанавливаться вместе с проектом.
  editorSettings?: StoryEditorSettings
  layers: EditorLayer[]
}

export function createEmptyStoryDocument(name = ''): StoryDocument {
  const now = new Date().toISOString()

  return {
    schemaVersion: 1,
    id: createId(),
    name,
    createdAt: now,
    updatedAt: now,
    canvas: {
      format: 'story',
      width: 1080,
      height: 1920,
      background: FRAME_BACKGROUND,
    },
    cells: [],
    layers: [],
  }
}
