export const styles = [
  { id: 'editorial', name: 'Editorial', description: 'Сдержанный контраст и приглушённые цвета' },
  { id: 'film', name: 'Film', description: 'Тёплый плёночный оттенок и мягкий контраст' },
  { id: 'minimal', name: 'Minimal', description: 'Спокойные цвета и лёгкое осветление' },
  { id: 'scrapbook', name: 'Scrapbook', description: 'Тёплый винтажный оттенок' },
  { id: 'art', name: 'Art', description: 'Выразительные цвета и усиленный контраст' },
  { id: 'colorful', name: 'Colorful', description: 'Яркие и насыщенные цвета' },
  { id: 'iphone15', name: 'iPhone 15', description: 'Чистые естественные цвета и мягкий контраст' },
  { id: 'kodak', name: 'Kodak Gold', description: 'Тёплая плёночная палитра и золотистые света' },
  { id: 'fuji', name: 'Fujifilm', description: 'Холодноватые тени и насыщенная зелень' },
] as const

export type StyleId = (typeof styles)[number]['id']
export type PhotoItem = { id: number; url: string; blob: Blob; name: string; rotation: number; scale: number; layerOrder: number; cropPositions: Record<'grid' | 'stack' | 'free', { x: number; y: number }>; freeX: number; freeY: number; width: number; height: number; frameStyle: 'none' | 'double' | 'square' | 'rounded' | 'polaroid'; frameColor: string; frameInnerColor: string; frameThickness: number; filterStyle: StyleId | null; filterIntensity: number }
export type TextOverlay = { value: string; font: string; size: number; color: string; opacity: number; outlineColor: string; outlineWidth: number; x: number; y: number; align: 'left' | 'center' | 'right' }


export function getStyleFilter(style: StyleId | null, intensity: number) {
  if (!style) return 'none'
  const strength = intensity / 100
  switch (style) {
    case 'editorial': return `contrast(${1 + 0.12 * strength}) saturate(${1 - 0.18 * strength}) brightness(${1 + 0.03 * strength})`
    case 'film': return `sepia(${0.28 * strength}) contrast(${1 + 0.08 * strength}) saturate(${1 - 0.22 * strength})`
    case 'minimal': return `saturate(${1 - 0.65 * strength}) brightness(${1 + 0.08 * strength}) contrast(${1 - 0.06 * strength})`
    case 'scrapbook': return `sepia(${0.18 * strength}) saturate(${1 + 0.18 * strength}) contrast(${1 - 0.08 * strength})`
    case 'art': return `saturate(${1 + 0.45 * strength}) contrast(${1 + 0.18 * strength}) hue-rotate(${-8 * strength}deg)`
    case 'colorful': return `saturate(${1 + 0.65 * strength}) contrast(${1 + 0.06 * strength})`
    case 'iphone15': return `saturate(${1 + 0.08 * strength}) contrast(${1 + 0.04 * strength}) brightness(${1 + 0.025 * strength})`
    case 'kodak': return `sepia(${0.24 * strength}) saturate(${1 + 0.22 * strength}) contrast(${1 + 0.08 * strength}) brightness(${1 + 0.025 * strength})`
    case 'fuji': return `sepia(${0.06 * strength}) saturate(${1 + 0.18 * strength}) contrast(${1 + 0.12 * strength}) hue-rotate(${-5 * strength}deg)`
  }
}

export const textFonts = [
  { label: 'Playfair Display · элегантный', value: "'Playfair Display', Georgia, serif" },
  { label: 'Prata · журнальный', value: "'Prata', Georgia, serif" },
  { label: 'Cormorant Garamond · контрастный', value: "'Cormorant Garamond', Georgia, serif" },
  { label: 'Lora · книжный', value: "'Lora', Georgia, serif" },
  { label: 'Manrope · современный', value: "'Manrope', Arial, sans-serif" },
  { label: 'Montserrat · геометрический', value: "'Montserrat', Arial, sans-serif" },
  { label: 'Oswald · узкий акцентный', value: "'Oswald', Arial, sans-serif" },
  { label: 'Unbounded · графичный', value: "'Unbounded', Arial, sans-serif" },
  { label: 'Comfortaa · округлый', value: "'Comfortaa', Arial, sans-serif" },
  { label: 'Caveat · рукописный', value: "'Caveat', cursive" },
  { label: 'Bad Script · каллиграфия', value: "'Bad Script', cursive" },
]

export const colorSwatches = ['#ffffff', '#f5f0e9', '#d8cec3', '#9a8170', '#786252', '#39332e', '#000000', '#c77b68', '#b65345', '#d9b8ad', '#e8cfae', '#b8c6b0', '#a8bdc9', '#c6b5d8']
