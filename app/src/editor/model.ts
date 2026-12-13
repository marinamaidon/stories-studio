export type CanvasFormat = 'story' | 'portrait' | 'square'

export interface CanvasSettings {
  format: CanvasFormat
  width: number
  height: number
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

export interface PhotoLayer extends BaseLayer {
  type: 'photo'
  assetId: string
  fit: 'cover' | 'contain'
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

export interface StoryDocument {
  schemaVersion: 1
  id: string
  name: string
  createdAt: string
  updatedAt: string
  canvas: CanvasSettings
  layers: EditorLayer[]
}

export function createEmptyStoryDocument(name = 'Новая история'): StoryDocument {
  const now = new Date().toISOString()

  return {
    schemaVersion: 1,
    id: crypto.randomUUID(),
    name,
    createdAt: now,
    updatedAt: now,
    canvas: {
      format: 'story',
      width: 1080,
      height: 1920,
      background: '#ffffff',
    },
    layers: [],
  }
}
