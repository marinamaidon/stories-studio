import { useEffect, useRef, useState } from 'react'
import './App.css'

const styles = [
  { id: 'editorial', name: 'Editorial' },
  { id: 'film', name: 'Film' },
  { id: 'minimal', name: 'Minimal' },
  { id: 'scrapbook', name: 'Scrapbook' },
  { id: 'art', name: 'Art' },
  { id: 'colorful', name: 'Colorful' },
] as const

type StyleId = (typeof styles)[number]['id']
type PhotoItem = { id: number; url: string; name: string; rotation: number; scale: number; layerOrder: number; cropPositions: Record<'grid' | 'stack' | 'free', { x: number; y: number }>; freeX: number; freeY: number; width: number; height: number; frameStyle: 'none' | 'double' | 'square' | 'rounded' | 'polaroid'; frameColor: string; frameInnerColor: string; frameThickness: number; filterStyle: StyleId | null; filterIntensity: number }
type TextOverlay = { value: string; font: string; size: number; color: string; opacity: number; outlineColor: string; outlineWidth: number; x: number; y: number; align: 'left' | 'center' | 'right' }
type TemplateId = 'classic' | 'focus' | 'editorial'

function getGridComposition(count: number, template: TemplateId, width: number, height: number, gap: number) {
  const placements: { column: string; row: string }[] = []
  const cells: { x: number; y: number; width: number; height: number }[] = []
  if (template === 'focus' && count > 1) {
    const rows = count - 1
    const leftWidth = (width - gap) * 1.35 / 2.35
    const rightWidth = width - gap - leftWidth
    const rowHeight = (height - gap * (rows - 1)) / rows
    placements.push({ column: '1', row: `1 / span ${rows}` })
    cells.push({ x: 0, y: 0, width: leftWidth, height })
    for (let index = 1; index < count; index++) {
      placements.push({ column: '2', row: String(index) })
      cells.push({ x: leftWidth + gap, y: (index - 1) * (rowHeight + gap), width: rightWidth, height: rowHeight })
    }
    return { columns: '1.35fr 1fr', rows: `repeat(${rows}, minmax(0, 1fr))`, placements, cells }
  }
  if (template === 'editorial' && count > 1) {
    const bottomCount = count - 1
    const columns = Math.min(2, bottomCount)
    const bottomRows = Math.ceil(bottomCount / columns)
    const topHeight = (height - gap * bottomRows) * 1.2 / (1.2 + bottomRows)
    const bottomHeight = (height - gap * bottomRows - topHeight) / bottomRows
    const columnWidth = (width - gap * (columns - 1)) / columns
    placements.push({ column: `1 / span ${columns}`, row: '1' })
    cells.push({ x: 0, y: 0, width, height: topHeight })
    for (let index = 1; index < count; index++) {
      const slot = index - 1
      const column = slot % columns
      const row = Math.floor(slot / columns)
      placements.push({ column: String(column + 1), row: String(row + 2) })
      cells.push({ x: column * (columnWidth + gap), y: topHeight + gap + row * (bottomHeight + gap), width: columnWidth, height: bottomHeight })
    }
    return { columns: `repeat(${columns}, minmax(0, 1fr))`, rows: `1.2fr repeat(${bottomRows}, minmax(0, 1fr))`, placements, cells }
  }
  const columns = Math.min(2, count)
  const rows = Math.ceil(count / columns)
  const cellWidth = (width - gap * (columns - 1)) / columns
  const cellHeight = (height - gap * (rows - 1)) / rows
  for (let index = 0; index < count; index++) {
    const column = index % columns
    const row = Math.floor(index / columns)
    placements.push({ column: String(column + 1), row: String(row + 1) })
    cells.push({ x: column * (cellWidth + gap), y: row * (cellHeight + gap), width: cellWidth, height: cellHeight })
  }
  return { columns: `repeat(${columns}, minmax(0, 1fr))`, rows: `repeat(${rows}, minmax(0, 1fr))`, placements, cells }
}

function getStyleFilter(style: StyleId | null, intensity: number) {
  if (!style) return 'none'
  const strength = intensity / 100
  switch (style) {
    case 'editorial': return `contrast(${1 + 0.12 * strength}) saturate(${1 - 0.18 * strength}) brightness(${1 + 0.03 * strength})`
    case 'film': return `sepia(${0.28 * strength}) contrast(${1 + 0.08 * strength}) saturate(${1 - 0.22 * strength})`
    case 'minimal': return `saturate(${1 - 0.65 * strength}) brightness(${1 + 0.08 * strength}) contrast(${1 - 0.06 * strength})`
    case 'scrapbook': return `sepia(${0.18 * strength}) saturate(${1 + 0.18 * strength}) contrast(${1 - 0.08 * strength})`
    case 'art': return `saturate(${1 + 0.45 * strength}) contrast(${1 + 0.18 * strength}) hue-rotate(${-8 * strength}deg)`
    case 'colorful': return `saturate(${1 + 0.65 * strength}) contrast(${1 + 0.06 * strength})`
  }
}

const textFonts = [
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


type ColorControlProps = { label: string; value: string; onChange: (value: string) => void; onPreview?: (value: string | null) => void; className?: string }

const colorSwatches = ['#ffffff', '#f5f0e9', '#d8cec3', '#9a8170', '#786252', '#39332e', '#000000', '#c77b68', '#b65345', '#d9b8ad', '#e8cfae', '#b8c6b0', '#a8bdc9', '#c6b5d8']

function ColorControl({ label, value, onChange, onPreview, className = '' }: ColorControlProps) {
  const [draft, setDraft] = useState(value)
  const [open, setOpen] = useState(false)
  useEffect(() => setDraft(value), [value])
  const isValid = /^#[0-9a-fA-F]{6}$/.test(draft)
  const closeWithoutSaving = () => { setDraft(value); onPreview?.(null); setOpen(false) }
  const updateDraft = (next: string) => { setDraft(next); onPreview?.(next) }
  return (
    <div className={'color-control ' + className}>
      <span className="color-control-label">{label}</span>
      <button type="button" className="color-picker-trigger" style={{ backgroundColor: value }} aria-label={'Открыть палитру: ' + label} aria-expanded={open} onClick={() => { if (open) closeWithoutSaving(); else { setDraft(value); onPreview?.(value); setOpen(true) } }} />
      <span className="color-value-label">{value.toUpperCase()}</span>
      {open && <div className="color-picker-popover">
        <div className="color-picker-heading"><span>{label}</span><button type="button" className="color-picker-close" aria-label="Закрыть палитру" onClick={closeWithoutSaving}>×</button></div>
        <div className="color-picker-swatches">{colorSwatches.map((color) => <button key={color} type="button" className={'color-picker-swatch ' + (draft.toLowerCase() === color ? 'active' : '')} style={{ backgroundColor: color }} aria-label={'Цвет ' + color} onMouseEnter={() => onPreview?.(color)} onMouseLeave={() => onPreview?.(draft)} onClick={() => updateDraft(color)} />)}</div>
        <div className="color-picker-custom"><input type="color" aria-label={'Выбрать цвет: ' + label} value={isValid ? draft : value} onChange={(event) => updateDraft(event.target.value)} /><input className="color-hex-input" aria-label={'HEX-код: ' + label} value={draft} maxLength={7} spellCheck={false} onChange={(event) => updateDraft(event.target.value)} /></div>
        <button type="button" className="color-confirm-button" onClick={() => { if (isValid) onChange(draft); onPreview?.(null); setOpen(false) }} disabled={!isValid}>ОК</button>
      </div>}
    </div>
  )
}

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [uploadNotice, setUploadNotice] = useState('')
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [selectedPhotoId, setSelectedPhotoId] = useState<number | null>(null)
  const [selectedStyle, setSelectedStyle] = useState<StyleId | null>(null)
  const [filterIntensity, setFilterIntensity] = useState(70)
  const [filterMode, setFilterMode] = useState<'all' | 'selected'>('all')
  const [layout, setLayout] = useState<'free' | 'grid' | 'stack'>('grid')
  const [template, setTemplate] = useState<TemplateId>('classic')
  const [frame, setFrame] = useState<'none' | 'double' | 'square' | 'rounded' | 'polaroid'>('none')
  const [frameMode, setFrameMode] = useState<'all' | 'selected'>('all')
  const [framePanelMode, setFramePanelMode] = useState<'canvas' | 'all' | 'selected'>('canvas')
  const [frameColor, setFrameColor] = useState('#ffffff')
  const [frameInnerColor, setFrameInnerColor] = useState('#8d7562')
  const [frameThickness, setFrameThickness] = useState(14)
  const [canvasFrame, setCanvasFrame] = useState<'none' | 'double' | 'square' | 'rounded' | 'polaroid'>('none')
  const [canvasFrameColor, setCanvasFrameColor] = useState('#ffffff')
  const [canvasFrameInnerColor, setCanvasFrameInnerColor] = useState('#8d7562')
  const [canvasFrameThickness, setCanvasFrameThickness] = useState(18)
  const [canvasFrameInset, setCanvasFrameInset] = useState(12)
  const [canvasOuterPreview, setCanvasOuterPreview] = useState<string | null>(null)
  const [canvasInnerPreview, setCanvasInnerPreview] = useState<string | null>(null)
  const [photoOuterPreview, setPhotoOuterPreview] = useState<string | null>(null)
  const [photoInnerPreview, setPhotoInnerPreview] = useState<string | null>(null)
  const [textColorPreview, setTextColorPreview] = useState<string | null>(null)
  const [textOutlinePreview, setTextOutlinePreview] = useState<string | null>(null)
  const [polaroidStyle, setPolaroidStyle] = useState<'classic' | 'wide' | 'compact'>('classic')
  const [textOverlay, setTextOverlay] = useState<TextOverlay | null>(null)
  const [previewMode, setPreviewMode] = useState<'canvas' | 'iphone'>('canvas')

  const photosRef = useRef<PhotoItem[]>([])
  const dragRef = useRef<{ id: number; pointerId: number; pointerX: number; pointerY: number; positionX: number; positionY: number } | null>(null)
  const cropDragRef = useRef<{ id: number; pointerId: number; pointerX: number; pointerY: number; positionX: number; positionY: number } | null>(null)
  const textDragRef = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null)
  const resizeDragRef = useRef<{ id: number; pointerId: number; pointerX: number; pointerY: number; width: number; height: number; corner: string } | null>(null)
  const cropPointersRef = useRef<Map<number, { x: number; y: number; photoId: number }>>(new Map())
  const pinchDragRef = useRef<{ id: number; distance: number; scale: number; pointerIds: [number, number] } | null>(null)
  photosRef.current = photos
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url)), [])
  useEffect(() => { if (photos.length <= 1 && filterMode !== 'all') setFilterMode('all') }, [photos.length, filterMode])
  useEffect(() => { if (photos.length <= 1 && layout === 'stack') setLayout('grid') }, [photos.length, layout])

  const selectedPhoto = photos.find((photo) => photo.id === selectedPhotoId) ?? null
  const overlappingPhotos = (() => {
    if (layout !== 'free' || !selectedPhoto) return []
    const columns = Math.min(2, photos.length)
    const rows = Math.ceil(photos.length / columns)
    const selectedIndex = photos.findIndex((photo) => photo.id === selectedPhoto.id)
    const boundsFor = (photo: PhotoItem, index: number) => {
      const baseX = (100 - columns * 46 - (columns - 1) * 3.25) / 2 + (index % columns) * 49.25 + 23 - 50
      const baseY = (100 - rows * 32 - (rows - 1) * .73) / 2 + Math.floor(index / columns) * 32.73 + 16 - 50
      const centerX = 50 + baseX + photo.freeX
      const centerY = 50 + baseY + photo.freeY
      return { left: centerX - photo.width / 2, right: centerX + photo.width / 2, top: centerY - photo.height / 2, bottom: centerY + photo.height / 2 }
    }
    const selectedBounds = boundsFor(selectedPhoto, selectedIndex)
    return photos.filter((photo, index) => {
      if (photo.id === selectedPhoto.id) return false
      const other = boundsFor(photo, index)
      return selectedBounds.left < other.right && selectedBounds.right > other.left && selectedBounds.top < other.bottom && selectedBounds.bottom > other.top
    })
  })()
  const selectedPhotoOverlaps = overlappingPhotos.length > 0
  const activeFilterStyle = filterMode === 'all' ? selectedStyle : selectedPhoto?.filterStyle ?? null
  const activeFilterIntensity = filterMode === 'all' ? filterIntensity : selectedPhoto?.filterIntensity ?? 70

  function applyFilterStyle(style: StyleId | null) {
    if (filterMode === 'all') setSelectedStyle(style)
    else updateSelected({ filterStyle: style })
  }

  function applyFilterIntensity(value: number) {
    if (filterMode === 'all') setFilterIntensity(value)
    else updateSelected({ filterIntensity: value })
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith('image/'))
    if (!files.length) {
      if (event.target.files?.length) window.alert('Выбери файлы изображений.')
      event.target.value = ''
      return
    }
    const remainingSlots = Math.max(0, 6 - photos.length)
    const acceptedFiles = files.slice(0, remainingSlots)
    const additions = acceptedFiles.map((file) => ({
      id: Date.now() + Math.random(),
      url: URL.createObjectURL(file),
      name: file.name,
      rotation: 0,
      scale: 100,
      layerOrder: 0,
      cropPositions: { grid: { x: 0, y: 0 }, stack: { x: 0, y: 0 }, free: { x: 0, y: 0 } },
      freeX: 0,
      freeY: 0,
      width: 46,
      height: 32,
      frameStyle: 'none' as const,
      frameColor: '#ffffff',
      frameInnerColor: '#8d7562',
      frameThickness: 14,
      filterStyle: null,
      filterIntensity: 70,
    }))
    if (additions.length) {
      setPhotos((current) => [...current, ...additions])
      if (!selectedPhotoId) setSelectedPhotoId(additions[0].id)
    }
    if (files.length > remainingSlots) {
      const skipped = files.length - acceptedFiles.length
      setUploadNotice(`В одной истории можно использовать максимум 6 фотографий. Добавлено: ${acceptedFiles.length}. Не добавлено: ${skipped}.`)
      setUploadModalOpen(true)
    } else {
      setUploadNotice('')
    }
    event.target.value = ''
  }

  function updateSelected(changes: Partial<PhotoItem>) {
    setPhotos((current) => current.map((photo) => photo.id === selectedPhotoId ? { ...photo, ...changes } : photo))
  }

  function handlePhotoPointerDown(event: React.PointerEvent<HTMLButtonElement>, photo: PhotoItem) {
    setSelectedPhotoId(photo.id)
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      id: photo.id,
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      positionX: layout === 'free' ? photo.freeX : photo.cropPositions[layout].x,
      positionY: layout === 'free' ? photo.freeY : photo.cropPositions[layout].y,
    }
  }

  function handlePhotoPointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const bounds = layout === 'free' ? event.currentTarget.parentElement?.getBoundingClientRect() ?? event.currentTarget.getBoundingClientRect() : event.currentTarget.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const deltaX = ((event.clientX - drag.pointerX) / bounds.width) * 100
    const deltaY = ((event.clientY - drag.pointerY) / bounds.height) * 100
    setPhotos((current) => current.map((photo) => photo.id === drag.id ? (layout === 'free' ? {
      ...photo,
      freeX: Math.max(-45, Math.min(45, drag.positionX + deltaX)),
      freeY: Math.max(-45, Math.min(45, drag.positionY + deltaY)),
    } : {
      ...photo,
      cropPositions: { ...photo.cropPositions, [layout]: { x: Math.max(-Math.max(100, (photo.scale - 100) / 2), Math.min(Math.max(100, (photo.scale - 100) / 2), drag.positionX + deltaX)), y: Math.max(-Math.max(100, (photo.scale - 100) / 2), Math.min(Math.max(100, (photo.scale - 100) / 2), drag.positionY + deltaY)) } },
    }) : photo))
  }

  function handlePhotoPointerUp(event: React.PointerEvent<HTMLElement>) {
    event.stopPropagation()
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
    if (resizeDragRef.current?.pointerId === event.pointerId) resizeDragRef.current = null
  }

  function handleResizePointerDown(event: React.PointerEvent<HTMLSpanElement>, photo: PhotoItem, corner: string) {
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    setSelectedPhotoId(photo.id)
    resizeDragRef.current = { id: photo.id, pointerId: event.pointerId, pointerX: event.clientX, pointerY: event.clientY, width: photo.width, height: photo.height, corner }
  }

  function handleResizePointerMove(event: React.PointerEvent<HTMLSpanElement>) {
    event.stopPropagation()
    const drag = resizeDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const bounds = event.currentTarget.parentElement?.parentElement?.getBoundingClientRect()
    if (!bounds) return
    const dx = ((event.clientX - drag.pointerX) / bounds.width) * 100
    const dy = ((event.clientY - drag.pointerY) / bounds.height) * 100
    const horizontal = drag.corner.includes('e') ? dx : drag.corner.includes('w') ? -dx : 0
    const vertical = drag.corner.includes('s') ? dy : drag.corner.includes('n') ? -dy : 0
    setPhotos((current) => current.map((photo) => {
      if (photo.id !== drag.id) return photo
      const maxWidth = 300
      const maxHeight = 300
      return { ...photo, width: Math.max(15, Math.min(maxWidth, drag.width + horizontal)), height: Math.max(12, Math.min(maxHeight, drag.height + vertical)) }
    }))
  }

  function handleFreePhotoPointerDown(event: React.PointerEvent<HTMLSpanElement>, photo: PhotoItem) {
    event.stopPropagation()
    setSelectedPhotoId(photo.id)
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { id: photo.id, pointerId: event.pointerId, pointerX: event.clientX, pointerY: event.clientY, positionX: photo.freeX, positionY: photo.freeY }
  }

  function handleFreePhotoPointerMove(event: React.PointerEvent<HTMLSpanElement>) {
    event.stopPropagation()
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const bounds = event.currentTarget.parentElement?.parentElement?.getBoundingClientRect()
    if (!bounds) return
    const deltaX = ((event.clientX - drag.pointerX) / bounds.width) * 100
    const deltaY = ((event.clientY - drag.pointerY) / bounds.height) * 100
    dragRef.current = { ...drag, pointerX: event.clientX, pointerY: event.clientY, positionX: drag.positionX + deltaX, positionY: drag.positionY + deltaY }
    const photoIndex = photos.findIndex((photo) => photo.id === drag.id)
    const columns = Math.min(2, photos.length)
    const rows = Math.ceil(photos.length / columns)
    const baseX = (100 - columns * 46 - (columns - 1) * 3.25) / 2 + (photoIndex % columns) * 49.25 + 23 - 50
    const baseY = (100 - rows * 32 - (rows - 1) * .73) / 2 + Math.floor(photoIndex / columns) * 32.73 + 16 - 50
    setPhotos((current) => current.map((photo) => photo.id === drag.id ? {
      ...photo,
      freeX: Math.max(-27 - baseX, Math.min(27 - baseX, drag.positionX + deltaX)),
      freeY: Math.max(-34 - baseY, Math.min(34 - baseY, drag.positionY + deltaY)),
    } : photo))
  }

  function handleCropPointerDown(event: React.PointerEvent<HTMLDivElement>, photo: PhotoItem) {
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    setSelectedPhotoId(photo.id)
    const existingPointers = Array.from(cropPointersRef.current.entries())
    if (existingPointers.some(([, point]) => point.photoId !== photo.id)) {
      cropPointersRef.current.clear()
      pinchDragRef.current = null
      cropDragRef.current = null
    }
    cropPointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY, photoId: photo.id })
    if (cropPointersRef.current.size === 2) {
      const pointerIds = Array.from(cropPointersRef.current.keys()) as [number, number]
      const first = cropPointersRef.current.get(pointerIds[0])!
      const second = cropPointersRef.current.get(pointerIds[1])!
      const distance = Math.hypot(second.x - first.x, second.y - first.y)
      pinchDragRef.current = { id: photo.id, distance, scale: photo.scale, pointerIds }
      cropDragRef.current = null
    } else {
      cropDragRef.current = { id: photo.id, pointerId: event.pointerId, pointerX: event.clientX, pointerY: event.clientY, positionX: photo.cropPositions[layout].x, positionY: photo.cropPositions[layout].y }
    }
  }

  function handleCropPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    event.stopPropagation()
    const point = cropPointersRef.current.get(event.pointerId)
    if (!point) return
    cropPointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY, photoId: point.photoId })
    const pinch = pinchDragRef.current
    if (pinch && pinch.pointerIds.every((pointerId) => cropPointersRef.current.has(pointerId))) {
      const first = cropPointersRef.current.get(pinch.pointerIds[0])!
      const second = cropPointersRef.current.get(pinch.pointerIds[1])!
      const distance = Math.hypot(second.x - first.x, second.y - first.y)
      const nextScale = Math.max(10, Math.min(1000, pinch.scale * distance / Math.max(1, pinch.distance)))
      setPhotos((current) => current.map((photo) => photo.id === pinch.id ? { ...photo, scale: nextScale } : photo))
      return
    }
    const drag = cropDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const deltaX = ((event.clientX - drag.pointerX) / bounds.width) * 100
    const deltaY = ((event.clientY - drag.pointerY) / bounds.height) * 100
    const activePhoto = photosRef.current.find((photo) => photo.id === drag.id)
    if (!activePhoto) return
    const panLimit = Math.max(100, (activePhoto.scale - 100) / 2)
    const nextX = Math.max(-panLimit, Math.min(panLimit, drag.positionX + deltaX))
    const nextY = Math.max(-panLimit, Math.min(panLimit, drag.positionY + deltaY))
    cropDragRef.current = { ...drag, pointerX: event.clientX, pointerY: event.clientY, positionX: nextX, positionY: nextY }
    setPhotos((current) => current.map((photo) => photo.id === drag.id ? { ...photo, cropPositions: { ...photo.cropPositions, [layout]: { x: nextX, y: nextY } } } : photo))
  }

  function handleCropPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    event.stopPropagation()
    const pinch = pinchDragRef.current
    cropPointersRef.current.delete(event.pointerId)
    if (pinch?.pointerIds.includes(event.pointerId)) {
      pinchDragRef.current = null
      cropDragRef.current = null
      const remaining = Array.from(cropPointersRef.current.entries()).find(([, point]) => point.photoId === pinch.id)
      if (remaining) {
        const [pointerId, point] = remaining
        const photo = photosRef.current.find((item) => item.id === pinch.id)
        const position = photo?.cropPositions[layout] ?? { x: 0, y: 0 }
        cropDragRef.current = { id: pinch.id, pointerId, pointerX: point.x, pointerY: point.y, positionX: position.x, positionY: position.y }
      }
    } else if (cropDragRef.current?.pointerId === event.pointerId) {
      cropDragRef.current = null
    }
  }

  function startNewStory() {
    photos.forEach((photo) => URL.revokeObjectURL(photo.url))
    setPhotos([])
    setSelectedPhotoId(null)
    setTextOverlay(null)
    setUploadNotice('')
    setUploadModalOpen(false)
    fileInputRef.current?.click()
  }

  function handleTextPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!textOverlay) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    textDragRef.current = { pointerX: event.clientX, pointerY: event.clientY, x: textOverlay.x, y: textOverlay.y }
  }

  function handleTextPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = textDragRef.current
    if (!drag) return
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect()
    if (!bounds) return
    const deltaX = ((event.clientX - drag.pointerX) / bounds.width) * 100
    const deltaY = ((event.clientY - drag.pointerY) / bounds.height) * 100
    drag.pointerX = event.clientX
    drag.pointerY = event.clientY
    setTextOverlay((current) => current ? {
      ...current,
      x: Math.max(-100, Math.min(200, current.x + deltaX)),
      y: Math.max(-100, Math.min(200, current.y + deltaY)),
    } : current)
  }

  function handleTextPointerUp() {
    textDragRef.current = null
  }

  async function exportStory() {
    const width = 1080
    const height = 1920
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) return

    await document.fonts.ready
    context.fillStyle = '#eee9e2'
    context.fillRect(0, 0, width, height)

    const inner = { x: 0, y: 0, width, height }
    const gap = 14
    let cells: { x: number; y: number; width: number; height: number }[] = []
    if (photos.length === 1 && layout !== 'free') {
      cells = [inner]
    } else if (layout === 'stack') {
      const cellHeight = (inner.height - gap * (photos.length - 1)) / photos.length
      cells = photos.map((_, index) => ({ x: inner.x, y: inner.y + index * (cellHeight + gap), width: inner.width, height: cellHeight }))
    } else if (layout === 'free') {
      const baseCellWidth = inner.width * .46
      const baseCellHeight = inner.height * .32
      const cellWidth = baseCellWidth
      const cellHeight = baseCellHeight
      const columns = Math.min(2, photos.length)
      const rows = Math.ceil(photos.length / columns)
      const totalHeight = rows * cellHeight + (rows - 1) * gap
      cells = photos.map((_, index) => {
        const row = Math.floor(index / columns)
        const column = index % columns
        const width = inner.width * photos[index].width / 100
        const height = inner.height * photos[index].height / 100
        const centerX = inner.x + (inner.width - columns * baseCellWidth - (columns - 1) * gap) / 2 + column * (baseCellWidth + gap) + baseCellWidth / 2 + (photos[index].freeX / 100) * inner.width
        const centerY = inner.y + (inner.height - totalHeight) / 2 + row * (baseCellHeight + gap) + baseCellHeight / 2 + (photos[index].freeY / 100) * inner.height
        return { x: centerX - width / 2, y: centerY - height / 2, width, height }
      })
    } else {
      cells = getGridComposition(photos.length, template, inner.width, inner.height, gap).cells
    }

    const exportItems = photos.map((photo, index) => ({ photo, cell: cells[index] })).sort((a, b) => a.photo.layerOrder - b.photo.layerOrder)
    for (const { photo, cell } of exportItems) {
      const image = new Image()
      image.src = photo.url
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve()
        image.onerror = () => reject(new Error('Не удалось загрузить одно из фото для экспорта.'))
      })
      const photoFrame = frameMode === 'all' ? frame : photo.frameStyle
      const photoFrameColor = frameMode === 'all' ? frameColor : photo.frameColor
      const photoFrameInnerColor = frameMode === 'all' ? frameInnerColor : photo.frameInnerColor
      const photoFrameThickness = (frameMode === 'all' ? frameThickness : photo.frameThickness) * (width / 430)
      const bottomSpace = photoFrame === 'polaroid' ? photoFrameThickness * (polaroidStyle === 'wide' ? 6 : polaroidStyle === 'compact' ? 2.5 : 4.2) : photoFrameThickness
      context.save()
      context.fillStyle = photoFrameColor
      if (photoFrame !== 'none') context.fillRect(cell.x, cell.y, cell.width, cell.height)
      if (photoFrame === 'double') {
        context.strokeStyle = photoFrameInnerColor
        context.lineWidth = 5 * (width / 430)
        context.strokeRect(cell.x + photoFrameThickness / 2, cell.y + photoFrameThickness / 2, cell.width - photoFrameThickness, cell.height - photoFrameThickness)
      }
      const inset = photoFrame === 'none' ? 0 : photoFrameThickness
      const imageCell = { x: cell.x + inset, y: cell.y + inset, width: cell.width - inset * 2, height: cell.height - inset - bottomSpace }
      if (photoFrame === 'rounded') {
        context.beginPath()
        context.roundRect(imageCell.x, imageCell.y, imageCell.width, imageCell.height, 28)
        context.clip()
      } else {
        context.beginPath()
        context.rect(imageCell.x, imageCell.y, imageCell.width, imageCell.height)
        context.clip()
      }
      context.translate(imageCell.x + imageCell.width / 2 + (photo.cropPositions[layout].x / 100) * imageCell.width, imageCell.y + imageCell.height / 2 + (photo.cropPositions[layout].y / 100) * imageCell.height)
      context.rotate(photo.rotation * Math.PI / 180)
      context.scale(photo.scale / 100, photo.scale / 100)
      const fit = Math.min(imageCell.width / image.naturalWidth, imageCell.height / image.naturalHeight)
      const drawWidth = image.naturalWidth * fit
      const drawHeight = image.naturalHeight * fit
      context.filter = photoFrame === 'polaroid' ? 'sepia(.22) contrast(1.04) saturate(.86)' : getStyleFilter(filterMode === 'all' ? selectedStyle : photo.filterStyle, filterMode === 'all' ? filterIntensity : photo.filterIntensity)
      context.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight)
      context.restore()
    }

    if (canvasFrame !== 'none') {
      context.save()
      context.strokeStyle = canvasFrameColor
      context.lineWidth = canvasFrameThickness * (width / 430)
      const frameInset = canvasFrameInset * (width / 430)
      if (canvasFrame === 'double') {
        context.strokeRect(frameInset + context.lineWidth / 2, frameInset + context.lineWidth / 2, width - frameInset * 2 - context.lineWidth, height - frameInset * 2 - context.lineWidth)
        context.strokeStyle = canvasFrameInnerColor
        context.strokeRect(frameInset + context.lineWidth * 2.2, frameInset + context.lineWidth * 2.2, width - frameInset * 2 - context.lineWidth * 4.4, height - frameInset * 2 - context.lineWidth * 4.4)
      } else if (canvasFrame === 'rounded') {
        context.beginPath()
        context.roundRect(frameInset + context.lineWidth / 2, frameInset + context.lineWidth / 2, width - frameInset * 2 - context.lineWidth, height - frameInset * 2 - context.lineWidth, 54)
        context.stroke()
      } else {
        context.strokeRect(frameInset + context.lineWidth / 2, frameInset + context.lineWidth / 2, width - frameInset * 2 - context.lineWidth, height - frameInset * 2 - context.lineWidth)
      }
      context.restore()
    }

    if (textOverlay?.value.trim()) {
      context.save()
      context.font = `600 ${textOverlay.size * (width / 430)}px ${textOverlay.font}`
      context.textAlign = textOverlay.align
      context.textBaseline = 'middle'
      context.globalAlpha = textOverlay.opacity / 100
      context.lineWidth = textOverlay.outlineWidth * (width / 430)
      context.strokeStyle = textOverlay.outlineColor
      context.fillStyle = textOverlay.color
      const lines = textOverlay.value.split('\\n')
      const lineHeight = textOverlay.size * (width / 430) * 1.15
      const x = (textOverlay.x / 100) * width
      const y = (textOverlay.y / 100) * height
      lines.forEach((line, index) => {
        const lineY = y + (index - (lines.length - 1) / 2) * lineHeight
        if (textOverlay.outlineWidth > 0) context.strokeText(line, x, lineY)
        context.fillText(line, x, lineY, width * .88)
      })
      context.restore()
    }

    canvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'stories-studio-story.png'
      link.click()
      URL.revokeObjectURL(url)
    }, 'image/png')
  }

  function removeSelected() {
    if (!selectedPhoto) return
    URL.revokeObjectURL(selectedPhoto.url)
    const remaining = photos.filter((photo) => photo.id !== selectedPhoto.id)
    setPhotos(remaining)
    setUploadNotice('')
    setSelectedPhotoId(remaining[0]?.id ?? null)
  }

  return (
    <main className="app">
      <header className="header">
        <h1>Stories Studio</h1>
        <span>YOUR CREATIVE SPACE</span>
      </header>

      <section className="welcome editor-welcome">
        <p className="eyebrow">CREATE SOMETHING BEAUTIFUL</p>
        <h2>Твои истории.<br />Твой стиль.</h2>
        <p className="description">Создавай уникальные истории с помощью фотографий, коллажей и творческих инструментов.</p>
        <button className="primary-button upload-primary-button" onClick={photos.length ? startNewStory : () => fileInputRef.current?.click()}>
          <span className="upload-icon" aria-hidden="true">⇧</span>
          {photos.length ? 'Новая история' : 'Загрузить фотографии'}
        </button>
        <p className="upload-limit-hint">Максимум 6 фотографий в одной истории</p>
        <input ref={fileInputRef} className="file-input" type="file" accept="image/*" multiple onChange={handlePhotoChange} aria-label="Выбрать фотографии" />
        <p className="upload-hint">Твоя история начинается здесь.</p>
        {uploadNotice && !uploadModalOpen && <p className="upload-error" role="status">{uploadNotice}</p>}
      </section>

      {photos.length > 0 && (
        <section className="editor-workspace">
          <div className="editor-topline">
            <div><p className="eyebrow">STORY EDITOR</p><h3>Твоя история</h3></div>
            <span>{photos.length} / 6 фото</span>
          </div>
          <div className="editor-layout">
            <div className="preview-column">
              <div className="preview-switch" role="group" aria-label="Режим предпросмотра">
                <button className={previewMode === 'canvas' ? 'tool-option active' : 'tool-option'} onClick={() => setPreviewMode('canvas')}>Холст</button>
                <button className={previewMode === 'iphone' ? 'tool-option active' : 'tool-option'} onClick={() => setPreviewMode('iphone')}>iPhone</button>
              </div>
              <div className={previewMode === 'iphone' ? 'iphone-frame' : 'plain-preview'}>
                {previewMode === 'iphone' && <div className="iphone-island" />}
                <div className="iphone-screen">
                  <div className={`story-canvas layout-${photos.length === 1 ? 'single' : layout} frame-none`} style={{ '--frame-size': `${frameThickness}px`, '--frame-color': frameColor, gridTemplateColumns: layout === 'grid' ? getGridComposition(photos.length, template, 100, 100, 0).columns : undefined, gridTemplateRows: layout === 'grid' ? getGridComposition(photos.length, template, 100, 100, 0).rows : undefined } as React.CSSProperties}>
                    {photos.map((photo, index) => (
                      <button
                        type="button"
                        key={photo.id}
                        className={`canvas-photo ${selectedPhotoId === photo.id ? 'is-selected' : ''} photo-frame-${frameMode === 'all' ? frame : photo.frameStyle}`} style={{ zIndex: photo.layerOrder, gridColumn: layout === 'grid' ? getGridComposition(photos.length, template, 100, 100, 0).placements[index]?.column : undefined, gridRow: layout === 'grid' ? getGridComposition(photos.length, template, 100, 100, 0).placements[index]?.row : undefined, '--photo-frame-size': `${frameMode === 'all' ? frameThickness : photo.frameThickness}px`, '--photo-frame-color': frameMode === 'all' ? (photoOuterPreview ?? frameColor) : (selectedPhotoId === photo.id ? photoOuterPreview ?? photo.frameColor : photo.frameColor), '--photo-frame-inner-color': frameMode === 'all' ? (photoInnerPreview ?? frameInnerColor) : (selectedPhotoId === photo.id ? photoInnerPreview ?? photo.frameInnerColor : photo.frameInnerColor), '--free-x': `${photo.freeX}%`, '--free-y': `${photo.freeY}%`, '--photo-width': `${photo.width}%`, '--photo-height': `${photo.height}%`, '--free-base-x': `${(100 - Math.min(2, photos.length) * 46 - (Math.min(2, photos.length) - 1) * 3.25) / 2 + (index % Math.min(2, photos.length)) * 49.25 + 23 - 50}%`, '--free-base-y': `${(100 - Math.ceil(photos.length / Math.min(2, photos.length)) * 32 - (Math.ceil(photos.length / Math.min(2, photos.length)) - 1) * .73) / 2 + Math.floor(index / Math.min(2, photos.length)) * 32.73 + 16 - 50}%`, '--polaroid-bottom': `${(frameMode === 'all' ? frameThickness : photo.frameThickness) * (polaroidStyle === 'wide' ? 6 : polaroidStyle === 'compact' ? 2.5 : 4.2)}px` } as React.CSSProperties}
                        onClick={() => setSelectedPhotoId(photo.id)}
                        onPointerDown={(event) => handlePhotoPointerDown(event, photo)}
                        onPointerMove={handlePhotoPointerMove}
                        onPointerUp={handlePhotoPointerUp}
                        onPointerCancel={handlePhotoPointerUp}
                        aria-label={`Выбрать фото ${index + 1}: ${photo.name}. Перетаскивай, чтобы изменить кадрирование.`}
                      >
                        <div className="photo-image-viewport" onPointerDown={(event) => handleCropPointerDown(event, photo)} onPointerMove={handleCropPointerMove} onPointerUp={handleCropPointerUp} onPointerCancel={handleCropPointerUp}>
                          <img src={photo.url} alt={photo.name} draggable={false} style={{
                            filter: (frameMode === 'all' ? frame : photo.frameStyle) === 'polaroid' ? 'sepia(.22) contrast(1.04) saturate(.86)' : getStyleFilter(filterMode === 'all' ? selectedStyle : photo.filterStyle, filterMode === 'all' ? filterIntensity : photo.filterIntensity),
                            position: 'absolute',
                            left: `calc(50% + ${photo.cropPositions[layout].x}%)`,
                            top: `calc(50% + ${photo.cropPositions[layout].y}%)`,
                            transform: `translate(-50%, -50%) rotate(${photo.rotation}deg) scale(${photo.scale / 100})`,
                          }} />
                        </div>
                        {layout === 'free' && <><span className="photo-resize-handle resize-nw" onPointerDown={(event) => handleResizePointerDown(event, photo, 'nw')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-n" onPointerDown={(event) => handleResizePointerDown(event, photo, 'n')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-ne" onPointerDown={(event) => handleResizePointerDown(event, photo, 'ne')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-e" onPointerDown={(event) => handleResizePointerDown(event, photo, 'e')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-se" onPointerDown={(event) => handleResizePointerDown(event, photo, 'se')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-s" onPointerDown={(event) => handleResizePointerDown(event, photo, 's')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-sw" onPointerDown={(event) => handleResizePointerDown(event, photo, 'sw')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-w" onPointerDown={(event) => handleResizePointerDown(event, photo, 'w')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-move-handle" role="button" aria-label="Переместить фотографию" onPointerDown={(event) => handleFreePhotoPointerDown(event, photo)} onPointerMove={handleFreePhotoPointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp}>✥</span></>}
                        <span className={`photo-selection-label ${selectedPhotoId === photo.id ? 'selected' : ''}`}>Фото {index + 1}{selectedPhotoId === photo.id ? ' · выбрано' : ''}</span>
                      </button>
                    ))}
                    {canvasFrame !== 'none' && <div className={`canvas-frame-overlay canvas-frame-${canvasFrame}`} style={{ '--canvas-frame-color': canvasOuterPreview ?? canvasFrameColor, '--canvas-frame-inner-color': canvasInnerPreview ?? canvasFrameInnerColor, '--canvas-frame-size': `${canvasFrameThickness}px`, '--canvas-frame-inset': `${canvasFrameInset}px` } as React.CSSProperties} />}
                    {textOverlay && textOverlay.value.trim() && <div className="story-text-overlay" style={{ left: `${textOverlay.x}%`, top: `${textOverlay.y}%`, fontFamily: textOverlay.font, fontSize: `${textOverlay.size}px`, color: textColorPreview ?? textOverlay.color, opacity: textOverlay.opacity / 100, textAlign: textOverlay.align, WebkitTextStroke: `${textOverlay.outlineWidth}px ${textOutlinePreview ?? textOverlay.outlineColor}` }} onPointerDown={handleTextPointerDown} onPointerMove={handleTextPointerMove} onPointerUp={handleTextPointerUp} onPointerCancel={handleTextPointerUp}>{textOverlay.value}</div>}
                    {photos.length === 0 && <span>Твоя история 9:16</span>}
                  </div>
                </div>
              </div>
              {selectedPhoto && <p className="selected-file-name preview-selected-file">{selectedPhoto.name}</p>}
              {selectedPhoto && <div className="tool-section">
                <h4>Выбранная фотография</h4>
                <p className="position-hint">Перетаскивай фото, чтобы кадрировать. Масштаб меняется ползунком, кнопками или жестом двумя пальцами.</p>
                <label className="range-control">Масштаб <output>{Math.round(selectedPhoto.scale)}%</output><input type="range" min="10" max="1000" value={selectedPhoto.scale} onChange={(event) => updateSelected({ scale: Number(event.target.value) })} /></label><div className="tool-options zoom-controls"><button className="tool-option" onClick={() => updateSelected({ scale: Math.max(10, selectedPhoto.scale / 1.15) })} aria-label="Уменьшить масштаб">−</button><button className="tool-option" onClick={() => updateSelected({ scale: Math.min(1000, selectedPhoto.scale * 1.15) })} aria-label="Увеличить масштаб">＋</button></div>
                <div className="tool-options photo-action-controls">
                  <button className="tool-option" onClick={() => updateSelected({ rotation: selectedPhoto.rotation - 90 })}>↶ Повернуть</button>
                  <button className="tool-option danger-option" onClick={removeSelected}>Удалить фото</button>
                </div>
              </div>}
            </div>

            <aside className="editor-tools">
              <div className="tool-section">
                <h4>Макет коллажа</h4>
                <div className="tool-options">
                  <button className={layout === 'grid' ? 'tool-option active' : 'tool-option'} onClick={() => setLayout('grid')}>Сетка</button>
                  {photos.length > 1 && <button className={layout === 'stack' ? 'tool-option active' : 'tool-option'} onClick={() => setLayout('stack')}>Стопка</button>}
                  <button className={layout === 'free' ? 'tool-option active' : 'tool-option'} onClick={() => setLayout('free')}>Свободно</button>
                </div>
              </div>
              <div className={`tool-section ${photos.length <= 1 ? 'tool-section-disabled' : ''}`}>
                <h4>Шаблон композиции</h4>
                <div className="tool-options">
                  <button className={template === 'classic' ? 'tool-option active' : 'tool-option'} onClick={() => setTemplate('classic')} disabled={layout !== 'grid' || photos.length < 2}>Равные фото</button>
                  <button className={template === 'focus' ? 'tool-option active' : 'tool-option'} onClick={() => setTemplate('focus')} disabled={layout !== 'grid' || photos.length < 2}>Главное фото</button>
                  <button className={template === 'editorial' ? 'tool-option active' : 'tool-option'} onClick={() => setTemplate('editorial')} disabled={layout !== 'grid' || photos.length < 2}>Журнал</button>
                </div>
                <p className="position-hint template-hint">Шаблоны доступны в режиме «Сетка». Они меняют только расположение фотографий.</p>
              </div>

              <div className="tool-section">
                <h4>Фильтр</h4>
                <div className="tool-options filter-mode-options">
                  <button className={filterMode === 'all' ? 'tool-option active' : 'tool-option'} onClick={() => setFilterMode('all')}>Ко всем фото</button>
                  {photos.length > 1 && <button className={filterMode === 'selected' ? 'tool-option active' : 'tool-option'} onClick={() => setFilterMode('selected')} disabled={!selectedPhoto}>К выбранному</button>}
                </div>
                <div className="tool-options filter-options">
                  {styles.map((style) => <button key={style.id} className={activeFilterStyle === style.id ? 'tool-option active' : 'tool-option'} onClick={() => applyFilterStyle(style.id)}>{style.name}</button>)}
                  <button className={!activeFilterStyle ? 'tool-option active' : 'tool-option'} onClick={() => applyFilterStyle(null)}>Без фильтра</button>
                </div>
                {activeFilterStyle && <label className="range-control">Интенсивность <output>{activeFilterIntensity}%</output><input type="range" min="0" max="100" value={activeFilterIntensity} onChange={(event) => applyFilterIntensity(Number(event.target.value))} /></label>}
              </div>

              <div className="tool-section">
                <h4>Рамка</h4>
                <div className="tool-options filter-mode-options">
                  <button className={framePanelMode === 'canvas' ? 'tool-option active' : 'tool-option'} onClick={() => setFramePanelMode('canvas')}>Общая</button>
                  <button className={framePanelMode === 'all' ? 'tool-option active' : 'tool-option'} onClick={() => { setFramePanelMode('all'); setFrameMode('all') }}>Индивидуальная ко всем</button>
                  <button className={framePanelMode === 'selected' ? 'tool-option active' : 'tool-option'} onClick={() => { setFramePanelMode('selected'); setFrameMode('selected') }} disabled={!selectedPhoto}>Индивидуальная</button>
                </div>
                <label className="range-control"><strong>Вид рамки</strong>
                  <select className="font-select" value={framePanelMode === 'canvas' ? canvasFrame : frameMode === 'all' ? frame : selectedPhoto?.frameStyle ?? 'none'} onChange={(event) => {
                    const value = event.target.value as 'none' | 'double' | 'square' | 'rounded' | 'polaroid'
                    if (framePanelMode === 'canvas') setCanvasFrame(value)
                    else if (frameMode === 'all') setFrame(value)
                    else updateSelected({ frameStyle: value })
                  }}>
                    <option value="none">Без рамки</option>
                    <option value="square">Классическая</option>
                    <option value="double">Двойная</option>
                    <option value="rounded">Скруглённая</option>
                    <option value="polaroid">Polaroid</option>
                  </select>
                </label>
                {framePanelMode === 'canvas' ? <>
                  <p className="position-hint frame-description">Общая рамка охватывает весь холст и все фотографии.</p>
                  {canvasFrame !== 'none' && <>
                    <label className="range-control">Толщина <output>{canvasFrameThickness}px</output><input type="range" min="2" max="60" value={canvasFrameThickness} onChange={(event) => setCanvasFrameThickness(Number(event.target.value))} /></label>
                    <ColorControl label="Внешний цвет" value={canvasFrameColor} onChange={setCanvasFrameColor} onPreview={setCanvasOuterPreview} className="frame-color-control" />
                    {canvasFrame === 'double' && <ColorControl label="Внутренний цвет" value={canvasFrameInnerColor} onChange={setCanvasFrameInnerColor} onPreview={setCanvasInnerPreview} className="frame-color-control" />}
                    <label className="range-control">Отступ от края холста <output>{canvasFrameInset}px</output><input type="range" min="0" max="48" value={canvasFrameInset} onChange={(event) => setCanvasFrameInset(Number(event.target.value))} /></label>
                  </>}
                </> : <>
                  {((frameMode === 'all' ? frame : selectedPhoto?.frameStyle ?? 'none') !== 'none') && <>
                    <label className="range-control">Толщина рамки <output>{frameMode === 'all' ? frameThickness : selectedPhoto?.frameThickness ?? 14}px</output><input type="range" min="2" max="42" value={frameMode === 'all' ? frameThickness : selectedPhoto?.frameThickness ?? 14} onChange={(event) => frameMode === 'all' ? setFrameThickness(Number(event.target.value)) : updateSelected({ frameThickness: Number(event.target.value) })} /></label>
                    {(frameMode === 'all' ? frame : selectedPhoto?.frameStyle ?? 'none') !== 'polaroid' && <ColorControl label="Внешний цвет" value={frameMode === 'all' ? frameColor : selectedPhoto?.frameColor ?? '#ffffff'} onChange={(value) => frameMode === 'all' ? setFrameColor(value) : updateSelected({ frameColor: value })} onPreview={setPhotoOuterPreview} className="frame-color-control" />}
                    {(frameMode === 'all' ? frame : selectedPhoto?.frameStyle ?? 'none') === 'double' && <ColorControl label="Внутренний цвет" value={frameMode === 'all' ? frameInnerColor : selectedPhoto?.frameInnerColor ?? '#8d7562'} onChange={(value) => frameMode === 'all' ? setFrameInnerColor(value) : updateSelected({ frameInnerColor: value })} onPreview={setPhotoInnerPreview} className="frame-color-control" />}
                  </>}
                  {(frameMode === 'all' ? frame : selectedPhoto?.frameStyle ?? 'none') === 'polaroid' && <>
                    <p className="palette-label">Вариант Polaroid</p>
                    <div className="tool-options">
                      <button className={polaroidStyle === 'classic' ? 'tool-option active' : 'tool-option'} onClick={() => setPolaroidStyle('classic')}>Классика</button>
                      <button className={polaroidStyle === 'wide' ? 'tool-option active' : 'tool-option'} onClick={() => setPolaroidStyle('wide')}>Широкое поле</button>
                      <button className={polaroidStyle === 'compact' ? 'tool-option active' : 'tool-option'} onClick={() => setPolaroidStyle('compact')}>Компактная</button>
                    </div>
                  </>}
                </>}
              </div>
              <div className="tool-section text-tool-section">
                <h4>Текст на истории</h4>
                {!textOverlay ? <button className="tool-option" onClick={() => setTextOverlay({ value: 'Твоя надпись', font: textFonts[0].value, size: 48, color: '#000000', opacity: 100, outlineColor: '#ffffff', outlineWidth: 0, x: 50, y: 50, align: 'center' })}>＋ Добавить текст</button> : <>
                  <textarea className="story-text-input" value={textOverlay.value} onFocus={() => { if (textOverlay.value === 'Твоя надпись') setTextOverlay({ ...textOverlay, value: '' }) }} onChange={(event) => setTextOverlay({ ...textOverlay, value: event.target.value })} placeholder="Напиши что-нибудь..." rows={3} />
                  <label className="range-control">Шрифт<select className="font-select" value={textOverlay.font} onChange={(event) => setTextOverlay({ ...textOverlay, font: event.target.value })}>{textFonts.map((font) => <option key={font.label} value={font.value}>{font.label}</option>)}</select></label>
                  <label className="range-control">Размер <output>{textOverlay.size}</output><input type="range" min="14" max="120" value={textOverlay.size} onChange={(event) => setTextOverlay({ ...textOverlay, size: Number(event.target.value) })} /></label>
                  <div className="text-style-row"><ColorControl label="Цвет текста" value={textOverlay.color} onChange={(value) => setTextOverlay({ ...textOverlay, color: value })} onPreview={setTextColorPreview} /><label className="text-opacity-label">Непрозрачность <output>{textOverlay.opacity}%</output><input type="range" min="0" max="100" value={textOverlay.opacity} onChange={(event) => setTextOverlay({ ...textOverlay, opacity: Number(event.target.value) })} /></label></div>
                  <div className="text-style-row"><ColorControl label="Цвет обводки" value={textOverlay.outlineColor} onChange={(value) => setTextOverlay({ ...textOverlay, outlineColor: value })} onPreview={setTextOutlinePreview} /><label className="text-opacity-label">Толщина обводки <output>{textOverlay.outlineWidth}px</output><input type="range" min="0" max="4" step="0.5" value={textOverlay.outlineWidth} onChange={(event) => setTextOverlay({ ...textOverlay, outlineWidth: Number(event.target.value) })} /></label></div>
                  <div className="tool-options text-align-options">
                    <button className={textOverlay.align === 'left' ? 'tool-option active' : 'tool-option'} onClick={() => setTextOverlay({ ...textOverlay, align: 'left' })}>Слева</button>
                    <button className={textOverlay.align === 'center' ? 'tool-option active' : 'tool-option'} onClick={() => setTextOverlay({ ...textOverlay, align: 'center' })}>По центру</button>
                    <button className={textOverlay.align === 'right' ? 'tool-option active' : 'tool-option'} onClick={() => setTextOverlay({ ...textOverlay, align: 'right' })}>Справа</button>
                    <button className="tool-option danger-option" onClick={() => setTextOverlay(null)}>Удалить текст</button>
                  </div>
                  <p className="position-hint">Надпись можно перетаскивать по холсту и выносить за его края.</p>
                </>}
              </div>

              {selectedPhoto && <div className="tool-section">
                <h4>Слои фотографий</h4>
                <p className="position-hint">{selectedPhotoOverlaps ? 'Фотографии перекрываются. Можно изменить порядок наложения.' : 'Управление слоями станет доступно, когда фотографии будут перекрываться.'}</p>
                <div className="tool-options">
                  <button className="tool-option" onClick={() => setPhotos((current) => { const overlappingIds = new Set(overlappingPhotos.map((photo) => photo.id)); const max = Math.max(selectedPhoto.layerOrder, ...current.filter((photo) => overlappingIds.has(photo.id)).map((photo) => photo.layerOrder)); return current.map((photo) => photo.id === selectedPhoto.id ? { ...photo, layerOrder: max + 1 } : photo) })} disabled={!selectedPhotoOverlaps || overlappingPhotos.every((photo) => selectedPhoto.layerOrder > photo.layerOrder)}>↑ На передний план</button>
                  <button className="tool-option" onClick={() => setPhotos((current) => { const overlappingIds = new Set(overlappingPhotos.map((photo) => photo.id)); const ordered = [...current].sort((a, b) => a.layerOrder - b.layerOrder).filter((photo) => photo.id !== selectedPhoto.id); const firstOverlap = ordered.findIndex((photo) => overlappingIds.has(photo.id)); ordered.splice(firstOverlap < 0 ? 0 : firstOverlap, 0, current.find((photo) => photo.id === selectedPhoto.id)!); const layerById = new Map(ordered.map((photo, index) => [photo.id, index])); return current.map((photo) => ({ ...photo, layerOrder: layerById.get(photo.id) ?? photo.layerOrder })) })} disabled={!selectedPhotoOverlaps || overlappingPhotos.every((photo) => selectedPhoto.layerOrder < photo.layerOrder)}>↓ На задний план</button>
                </div>
              </div>}

              <div className="editor-actions"><button className="add-photo-button" onClick={() => fileInputRef.current?.click()} disabled={photos.length >= 6}>＋ Добавить фото</button><button className="export-button" onClick={exportStory}>Экспорт PNG · 1080 × 1920</button></div>
            </aside>
          </div>
        </section>
      )}

      {uploadModalOpen && <div className="upload-modal-backdrop" role="presentation" onClick={() => setUploadModalOpen(false)}><div className="upload-modal" role="alertdialog" aria-modal="true" aria-labelledby="upload-modal-title" onClick={(event) => event.stopPropagation()}><h3 id="upload-modal-title">Максимум 6 фотографий</h3><p>{uploadNotice}</p><button className="upload-modal-button" onClick={() => { setUploadModalOpen(false); setUploadNotice('') }}>Понятно</button></div></div>}
      <section className="styles">
        <h3>Выбери настроение</h3>
        <p className="styles-description">Шесть визуальных направлений для твоих историй.</p>
        <div className="style-list">
          {styles.map((style) => <button key={style.id} type="button" className={`style-card ${style.id}${selectedStyle === style.id ? ' selected' : ''}`} onClick={() => applyFilterStyle(style.id)} aria-pressed={activeFilterStyle === style.id}>{style.name}</button>)}
        </div>
      </section>
    </main>
  )
}

export default App
