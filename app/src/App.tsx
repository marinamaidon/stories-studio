import { useEffect, useRef, useState } from 'react'
import { ColorControl } from './components/ColorControl'
import './App.css'
import './MobileEditor.css'
import { getGridComposition, type TemplateId } from './utils/gridComposition'
import { getStyleFilter, styles, textFonts, type PhotoItem, type StyleId, type TextOverlay } from './editorConfig'
import { deleteNamedProject, listProjects, loadNamedProject, renameNamedProject, saveNamedProject, type ProjectSummary } from './utils/projectStorage'
import { stickerCategories } from './stickerCatalog'

type StickerItem = { id: number; value: string; x: number; y: number; size: number; rotation: number }
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}
type CorrectionSnapshot = {
  selectedStyle: StyleId | null; filterIntensity: number; filterMode: 'all' | 'selected'
  brightness: number; blur: number; contrast: number; saturation: number; temperature: number; tint: number
  fade: number; highlights: number; shadows: number; vignette: number; grain: number; sharpness: number; denoise: number
  hslHue: number; hslSaturation: number; hslLightness: number; curveShadows: number; curveMidtones: number; curveHighlights: number
}

type SavedProject = {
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
  stickers?: StickerItem[]
  brightness?: number
  blur?: number
  contrast?: number
  saturation?: number
  temperature?: number
  tint?: number
  fade?: number
  highlights?: number
  shadows?: number
  vignette?: number
  grain?: number
  sharpness?: number
  denoise?: number
  hslHue?: number
  hslSaturation?: number
  hslLightness?: number
  curveShadows?: number
  curveMidtones?: number
  curveHighlights?: number
}

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const storyCanvasRef = useRef<HTMLDivElement>(null)
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [uploadNotice, setUploadNotice] = useState('')
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const [selectedPhotoId, setSelectedPhotoId] = useState<number | null>(null)
  const [selectedStyle, setSelectedStyle] = useState<StyleId | null>(null)
  const [filterIntensity, setFilterIntensity] = useState(70)
  const [brightness, setBrightness] = useState(100)
  const [blur, setBlur] = useState(0)
  const [contrast, setContrast] = useState(100)
  const [saturation, setSaturation] = useState(100)
  const [temperature, setTemperature] = useState(0)
  const [tint, setTint] = useState(0)
  const [fade, setFade] = useState(0)
  const [highlights, setHighlights] = useState(0)
  const [shadows, setShadows] = useState(0)
  const [vignette, setVignette] = useState(0)
  const [grain, setGrain] = useState(0)
  const [sharpness, setSharpness] = useState(0)
  const [denoise, setDenoise] = useState(0)
  const [hslHue, setHslHue] = useState(0)
  const [hslSaturation, setHslSaturation] = useState(0)
  const [hslLightness, setHslLightness] = useState(0)
  const [curveShadows, setCurveShadows] = useState(0)
  const [curveMidtones, setCurveMidtones] = useState(0)
  const [curveHighlights, setCurveHighlights] = useState(0)
  const [beforeAfter, setBeforeAfter] = useState(false)
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [historySize, setHistorySize] = useState(0)
  const [projectReady, setProjectReady] = useState(false)
  const [filterMode, setFilterMode] = useState<'all' | 'selected'>('all')
  const [layout, setLayout] = useState<'free' | 'grid' | 'stack'>('grid')
  const [photoGap, setPhotoGap] = useState(10)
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
  const [canvasFrameInset, setCanvasFrameInset] = useState(0)
  const [clearOutsideFrame, setClearOutsideFrame] = useState(false)
  const [canvasOuterPreview, setCanvasOuterPreview] = useState<string | null>(null)
  const [canvasInnerPreview, setCanvasInnerPreview] = useState<string | null>(null)
  const [photoOuterPreview, setPhotoOuterPreview] = useState<string | null>(null)
  const [photoInnerPreview, setPhotoInnerPreview] = useState<string | null>(null)
  const [textColorPreview, setTextColorPreview] = useState<string | null>(null)
  const [textOutlinePreview, setTextOutlinePreview] = useState<string | null>(null)
  const [polaroidStyle, setPolaroidStyle] = useState<'classic' | 'wide' | 'compact'>('classic')
  const [textOverlay, setTextOverlay] = useState<TextOverlay | null>(null)
  const [stickers, setStickers] = useState<StickerItem[]>([])
  const [stickerCategory, setStickerCategory] = useState('aesthetic')
  const [stickerSearch, setStickerSearch] = useState('')
  const [stickerFavorites, setStickerFavorites] = useState<string[]>([])
  const [showStickerFavorites, setShowStickerFavorites] = useState(false)
  const [selectedStickerId, setSelectedStickerId] = useState<number | null>(null)
  const [previewMode, setPreviewMode] = useState<'canvas' | 'iphone'>('canvas')
  const [savedProjects, setSavedProjects] = useState<ProjectSummary[]>([])
  const [selectedSavedProjectId, setSelectedSavedProjectId] = useState('')
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null)
  const [showIosInstallHelp, setShowIosInstallHelp] = useState(false)
  const [isAppInstalled, setIsAppInstalled] = useState(false)
  const [isOnline, setIsOnline] = useState(navigator.onLine)

  const projectLoadedRef = useRef(false)
  const correctionHistoryRef = useRef<CorrectionSnapshot[]>([])
  const historyApplyRef = useRef(false)
  const photosRef = useRef<PhotoItem[]>([])
  const dragRef = useRef<{ id: number; pointerId: number; pointerX: number; pointerY: number; positionX: number; positionY: number } | null>(null)
  const cropDragRef = useRef<{ id: number; pointerId: number; pointerX: number; pointerY: number; positionX: number; positionY: number } | null>(null)
  const textDragRef = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null)
  const resizeDragRef = useRef<{ id: number; pointerId: number; pointerX: number; pointerY: number; width: number; height: number; corner: string } | null>(null)
  const cropPointersRef = useRef<Map<number, { x: number; y: number; photoId: number }>>(new Map())
  const pinchDragRef = useRef<{ id: number; distance: number; scale: number; pointerIds: [number, number] } | null>(null)
  photosRef.current = photos
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url)), [])
  useEffect(() => { void refreshSavedProjects() }, [])

  useEffect(() => {
    const updateConnection = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateConnection)
    window.addEventListener('offline', updateConnection)
    return () => {
      window.removeEventListener('online', updateConnection)
      window.removeEventListener('offline', updateConnection)
    }
  }, [])

  useEffect(() => {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true
    setIsAppInstalled(isStandalone)
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as InstallPromptEvent)
    }
    const handleInstalled = () => {
      setIsAppInstalled(true)
      setInstallPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  const isIosDevice = /iphone|ipad|ipod/i.test(navigator.userAgent)
  async function installApp() {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  function refreshApp() {
    window.location.reload()
  }


  useEffect(() => {
    // Черновик редактора не восстанавливаем после перезагрузки.
    // Сохранённые пользователем проекты остаются в отдельном хранилище.
    projectLoadedRef.current = true
    setProjectReady(true)
  }, [])

  useEffect(() => {
    if (!projectReady) return
    if (historyApplyRef.current) { historyApplyRef.current = false; return }
    const snapshot: CorrectionSnapshot = { selectedStyle, filterIntensity, filterMode, brightness, blur, contrast, saturation, temperature, tint, fade, highlights, shadows, vignette, grain, sharpness, denoise, hslHue, hslSaturation, hslLightness, curveShadows, curveMidtones, curveHighlights }
    const history = correctionHistoryRef.current
    if (history[history.length - 1] && JSON.stringify(history[history.length - 1]) === JSON.stringify(snapshot)) return
    const next = history.slice(0, historyIndex + 1)
    next.push(snapshot)
    if (next.length > 40) next.shift()
    correctionHistoryRef.current = next
    setHistoryIndex(next.length - 1)
    setHistorySize(next.length)
  }, [projectReady, selectedStyle, filterIntensity, filterMode, brightness, blur, contrast, saturation, temperature, tint, fade, highlights, shadows, vignette, grain, sharpness, denoise, hslHue, hslSaturation, hslLightness, curveShadows, curveMidtones, curveHighlights])

  function applyCorrectionSnapshot(snapshot: CorrectionSnapshot, nextIndex: number) {
    historyApplyRef.current = true
    setSelectedStyle(snapshot.selectedStyle); setFilterIntensity(snapshot.filterIntensity); setFilterMode(snapshot.filterMode)
    setBrightness(snapshot.brightness); setBlur(snapshot.blur); setContrast(snapshot.contrast); setSaturation(snapshot.saturation)
    setTemperature(snapshot.temperature); setTint(snapshot.tint); setFade(snapshot.fade); setHighlights(snapshot.highlights); setShadows(snapshot.shadows); setVignette(snapshot.vignette)
    setGrain(snapshot.grain); setSharpness(snapshot.sharpness); setDenoise(snapshot.denoise)
    setHslHue(snapshot.hslHue); setHslSaturation(snapshot.hslSaturation); setHslLightness(snapshot.hslLightness)
    setCurveShadows(snapshot.curveShadows); setCurveMidtones(snapshot.curveMidtones); setCurveHighlights(snapshot.curveHighlights)
    setHistoryIndex(nextIndex)
  }

  function undoCorrection() {
    if (historyIndex <= 0) return
    applyCorrectionSnapshot(correctionHistoryRef.current[historyIndex - 1], historyIndex - 1)
  }

  function redoCorrection() {
    if (historyIndex >= historySize - 1) return
    applyCorrectionSnapshot(correctionHistoryRef.current[historyIndex + 1], historyIndex + 1)
  }

  useEffect(() => { if (photos.length <= 1 && filterMode !== 'all') setFilterMode('all') }, [photos.length, filterMode])
  useEffect(() => { if (photos.length <= 1 && layout !== 'grid') setLayout('grid') }, [photos.length, layout])
  useEffect(() => { if (photos.length <= 1 && framePanelMode !== 'canvas') setFramePanelMode('canvas') }, [photos.length, framePanelMode])

  const toneCurveTable = Array.from({ length: 33 }, (_, index) => {
    const x = index / 32
    const shadowWeight = Math.max(0, 1 - x * 2) ** 2
    const highlightWeight = Math.max(0, x * 2 - 1) ** 2
    const midtoneWeight = Math.sin(Math.PI * x)
    return Math.max(0, Math.min(1, x + (curveShadows * shadowWeight + curveMidtones * midtoneWeight + curveHighlights * highlightWeight) / 160)).toFixed(4)
  }).join(' ')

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
    const imageExtensions = /\.(avif|bmp|gif|heic|heif|jpe?g|png|tiff?|webp)$/i
    const files = Array.from(event.target.files ?? []).filter((file) => file.type.startsWith('image/') || imageExtensions.test(file.name))
    if (!files.length) {
      if (event.target.files?.length) window.alert('Выбери файлы изображений.')
      event.target.value = ''
      return
    }
    const remainingSlots = Math.max(0, 6 - photos.length)
    if (photos.length === 0) {
      setSelectedStyle(null)
      setFilterIntensity(70)
      setFilterMode('all')
      setBrightness(100); setBlur(0); setContrast(100); setSaturation(100)
      setTemperature(0); setTint(0); setFade(0); setHighlights(0); setShadows(0)
      setVignette(0); setGrain(0); setSharpness(0); setDenoise(0)
      setHslHue(0); setHslSaturation(0); setHslLightness(0)
      setCurveShadows(0); setCurveMidtones(0); setCurveHighlights(0)
      correctionHistoryRef.current = []
      setHistoryIndex(-1); setHistorySize(0)
    }
    const acceptedFiles = files.slice(0, remainingSlots)
    const additions = acceptedFiles.map((file) => ({
      id: Date.now() + Math.random(),
      url: URL.createObjectURL(file),
      blob: file,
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

  async function refreshSavedProjects() {
    try {
      setSavedProjects(await listProjects())
    } catch (error) {
      console.error('Не удалось получить список проектов:', error)
    }
  }

  function getCurrentProject(): SavedProject {
    return {
      photos: photos.map(({ url: _url, ...photo }) => photo),
      selectedPhotoId, selectedStyle, filterIntensity, filterMode, layout, photoGap,
      template, frame, frameMode, framePanelMode, frameColor, frameInnerColor,
      frameThickness, canvasFrame, canvasFrameColor, canvasFrameInnerColor,
      canvasFrameThickness, canvasFrameInset, clearOutsideFrame, polaroidStyle, textOverlay, stickers,
      brightness, blur, contrast, saturation, temperature, tint, fade, highlights, shadows, vignette, grain, sharpness, denoise, hslHue, hslSaturation, hslLightness, curveShadows, curveMidtones, curveHighlights,
    }
  }

  async function saveNamedCurrentProject() {
    if (!photos.length) return
    const name = window.prompt('Название проекта:', 'Моя история')
    if (!name?.trim()) return
    const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : String(Date.now())
    try {
      await saveNamedProject(id, name.trim(), getCurrentProject())
      await refreshSavedProjects()
      setSelectedSavedProjectId(id)
      window.alert('Проект сохранён.')
    } catch (error) {
      console.error('Не удалось сохранить проект:', error)
      window.alert('Не удалось сохранить проект.')
    }
  }

  async function openSavedProject(id: string) {
    try {
      const saved = await loadNamedProject<SavedProject>(id)
      if (!saved) return
      photos.forEach((photo) => URL.revokeObjectURL(photo.url))
      setPhotos(saved.photos.map((photo) => ({ ...photo, url: URL.createObjectURL(photo.blob) })))
      setSelectedPhotoId(saved.selectedPhotoId)
      setSelectedStyle(saved.selectedStyle)
      setFilterIntensity(saved.filterIntensity)
      setFilterMode(saved.filterMode)
      setLayout(saved.layout)
      setPhotoGap(saved.photoGap)
      setTemplate(saved.template)
      setFrame(saved.frame)
      setFrameMode(saved.frameMode)
      setFramePanelMode(saved.framePanelMode)
      setFrameColor(saved.frameColor)
      setFrameInnerColor(saved.frameInnerColor)
      setFrameThickness(saved.frameThickness)
      setCanvasFrame(saved.canvasFrame)
      setCanvasFrameColor(saved.canvasFrameColor)
      setCanvasFrameInnerColor(saved.canvasFrameInnerColor)
      setCanvasFrameThickness(saved.canvasFrameThickness)
      setCanvasFrameInset(saved.canvasFrameInset)
      setClearOutsideFrame(saved.clearOutsideFrame)
      setPolaroidStyle(saved.polaroidStyle)
      setTextOverlay(saved.textOverlay)
      setBrightness(saved.brightness ?? 100)
      setBlur(saved.blur ?? 0)
      setContrast(saved.contrast ?? 100)
      setSaturation(saved.saturation ?? 100)
      setTemperature(saved.temperature ?? 0)
      setTint(saved.tint ?? 0)
      setFade(saved.fade ?? 0)
      setHighlights(saved.highlights ?? 0)
      setShadows(saved.shadows ?? 0)
      setVignette(saved.vignette ?? 0)
      setGrain(saved.grain ?? 0)
      setSharpness(saved.sharpness ?? 0)
      setDenoise(saved.denoise ?? 0)
      setHslHue(saved.hslHue ?? 0)
      setHslSaturation(saved.hslSaturation ?? 0)
      setHslLightness(saved.hslLightness ?? 0)
      setCurveShadows(saved.curveShadows ?? 0)
      setCurveMidtones(saved.curveMidtones ?? 0)
      setCurveHighlights(saved.curveHighlights ?? 0)
      setStickers(saved.stickers ?? [])
      setSelectedSavedProjectId(id)
    } catch (error) {
      console.error('Не удалось открыть проект:', error)
      window.alert('Не удалось открыть проект.')
    }
  }

  async function renameSavedProject() {
    if (!selectedSavedProjectId) return
    const project = savedProjects.find((item) => item.id === selectedSavedProjectId)
    if (!project) return
    const name = window.prompt('Новое название проекта:', project.name)
    if (!name?.trim() || name.trim() === project.name) return
    try {
      await renameNamedProject(selectedSavedProjectId, name.trim())
      await refreshSavedProjects()
    } catch (error) {
      console.error('Не удалось переименовать проект:', error)
      window.alert('Не удалось переименовать проект.')
    }
  }

  async function removeSavedProject() {
    if (!selectedSavedProjectId) return
    const project = savedProjects.find((item) => item.id === selectedSavedProjectId)
    if (!project || !window.confirm(`Удалить проект «${project.name}»?`)) return
    try {
      await deleteNamedProject(selectedSavedProjectId)
      setSelectedSavedProjectId('')
      await refreshSavedProjects()
    } catch (error) {
      console.error('Не удалось удалить проект:', error)
      window.alert('Не удалось удалить проект.')
    }
  }

  function startNewStory() {
    photos.forEach((photo) => URL.revokeObjectURL(photo.url))
    setPhotos([])
    setSelectedPhotoId(null)
    setSelectedSavedProjectId('')
    setTextOverlay(null)
    setStickers([])
    setSelectedStickerId(null)
    setUploadNotice('')
    setUploadModalOpen(false)
    fileInputRef.current?.click()
  }

  function addSticker(value: string) {
    const id = Date.now() + Math.random()
    setStickers((current) => [...current, { id, value, x: 50, y: 50, size: 54, rotation: 0 }])
    setSelectedStickerId(id)
  }
  function updateSticker(id: number, changes: Partial<StickerItem>) { setStickers((current) => current.map((item) => item.id === id ? { ...item, ...changes } : item)) }
  function handleStickerPointerDown(event: React.PointerEvent<HTMLDivElement>, sticker: StickerItem) { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); setSelectedStickerId(sticker.id); event.currentTarget.dataset.dragX = String(event.clientX); event.currentTarget.dataset.dragY = String(event.clientY) }
  function handleStickerPointerMove(event: React.PointerEvent<HTMLDivElement>, sticker: StickerItem) { if (!event.currentTarget.hasPointerCapture(event.pointerId)) return; const bounds = storyCanvasRef.current?.getBoundingClientRect(); if (!bounds) return; const lastX = Number(event.currentTarget.dataset.dragX ?? event.clientX); const lastY = Number(event.currentTarget.dataset.dragY ?? event.clientY); const dx = (event.clientX - lastX) / bounds.width * 100; const dy = (event.clientY - lastY) / bounds.height * 100; event.currentTarget.dataset.dragX = String(event.clientX); event.currentTarget.dataset.dragY = String(event.clientY); updateSticker(sticker.id, { x: Math.max(0, Math.min(100, sticker.x + dx)), y: Math.max(0, Math.min(100, sticker.y + dy)) }) }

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
      x: Math.max(0, Math.min(100, current.x + deltaX)),
      y: Math.max(0, Math.min(100, current.y + deltaY)),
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
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)

    // Use the real preview element rectangles so export follows the exact CSS grid and frame insets.
    const previewCanvas = storyCanvasRef.current
    if (!previewCanvas) return
    const canvasRect = previewCanvas.getBoundingClientRect()
    const scaleX = width / canvasRect.width
    const scaleY = height / canvasRect.height
    const previewItems = Array.from(previewCanvas.querySelectorAll<HTMLButtonElement>('.canvas-photo')).map((element) => {
      const cellRect = element.getBoundingClientRect()
      const viewport = element.querySelector<HTMLElement>('.photo-image-viewport')
      const viewportRect = viewport?.getBoundingClientRect() ?? cellRect
      return {
        cell: {
          x: (cellRect.left - canvasRect.left) * scaleX,
          y: (cellRect.top - canvasRect.top) * scaleY,
          width: cellRect.width * scaleX,
          height: cellRect.height * scaleY,
        },
        imageCell: {
          x: (viewportRect.left - canvasRect.left) * scaleX,
          y: (viewportRect.top - canvasRect.top) * scaleY,
          width: viewportRect.width * scaleX,
          height: viewportRect.height * scaleY,
        },
      }
    })
    if (previewItems.length !== photos.length) return

    const exportItems = photos.map((photo, index) => ({ photo, ...previewItems[index] })).sort((a, b) => a.photo.layerOrder - b.photo.layerOrder)
    for (const { photo, cell, imageCell } of exportItems) {
      const image = new Image()
      image.src = photo.url
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve()
        image.onerror = () => reject(new Error('Не удалось загрузить одно из фото для экспорта.'))
      })
      const photoFrame = frameMode === 'all' ? frame : photo.frameStyle
      const photoFrameColor = frameMode === 'all' ? frameColor : photo.frameColor
      const photoFrameInnerColor = frameMode === 'all' ? frameInnerColor : photo.frameInnerColor
      const photoFrameThickness = (frameMode === 'all' ? frameThickness : photo.frameThickness) * scaleX
      context.save()
      context.fillStyle = layout === 'stack' ? '#ffffff' : photoFrameColor
      if (layout === 'stack') {
        context.shadowColor = 'rgba(35, 28, 22, .28)'
        context.shadowBlur = 22 * scaleX
        context.shadowOffsetX = 0
        context.shadowOffsetY = 9 * scaleY
        context.fillRect(cell.x, cell.y, cell.width, cell.height)
        context.shadowColor = 'transparent'
        context.shadowBlur = 0
        context.shadowOffsetX = 0
        context.shadowOffsetY = 0
      } else if (photoFrame !== 'none') context.fillRect(cell.x, cell.y, cell.width, cell.height)
      if (photoFrame === 'double') {
        const outerBand = 2 * scaleX
        context.strokeStyle = photoFrameInnerColor
        context.lineWidth = Math.max(0, photoFrameThickness - outerBand)
        const inset = (photoFrameThickness + outerBand) / 2
        context.strokeRect(cell.x + inset, cell.y + inset, cell.width - inset * 2, cell.height - inset * 2)
      }
      // imageCell comes from the actual preview viewport, including borders and frame padding.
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
      // The preview uses object-fit: contain, so export must use the same fit rule.
      const fit = Math.min(imageCell.width / image.naturalWidth, imageCell.height / image.naturalHeight)
      const drawWidth = image.naturalWidth * fit
      const drawHeight = image.naturalHeight * fit
      context.filter = [photoFrame === 'polaroid' ? 'sepia(.22) contrast(1.04) saturate(.86)' : getStyleFilter(filterMode === 'all' ? selectedStyle : photo.filterStyle, filterMode === 'all' ? filterIntensity : photo.filterIntensity), `brightness(${brightness + (shadows + highlights) * 0.12}%)`, `blur(${blur + denoise * 0.012}px)`, `contrast(${contrast + sharpness * 0.12 + (highlights - shadows) * 0.1}%)`, `saturate(${saturation}%)`, `sepia(${Math.max(0, temperature) / 180})`, `hue-rotate(${(-temperature * 0.35) + (tint * 0.25) + hslHue}deg)`, `url(#stories-tone-curve)`, `saturate(${Math.max(0, 1 + hslSaturation / 100)})`, `brightness(${100 + hslLightness}%)`].join(' ')
      context.drawImage(image, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight)
      context.filter = 'none'
      if (fade > 0) { context.fillStyle = `rgba(255,255,255,${fade / 100 * .42})`; context.fillRect(-drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight) }
      if (vignette > 0) { const radius = Math.max(drawWidth, drawHeight) * .72; const gradient = context.createRadialGradient(0, 0, radius * (1 - vignette / 100 * .72), 0, 0, radius); gradient.addColorStop(0, 'rgba(20,15,12,0)'); gradient.addColorStop(1, `rgba(20,15,12,${vignette / 100 * .78})`); context.fillStyle = gradient; context.fillRect(-drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight) }
      if (grain > 0) {
        const noiseCanvas = document.createElement('canvas')
        noiseCanvas.width = 160
        noiseCanvas.height = 160
        const noiseContext = noiseCanvas.getContext('2d')
        if (noiseContext) {
          const noise = noiseContext.createImageData(160, 160)
          for (let i = 0; i < noise.data.length; i += 4) {
            const value = Math.random() > .5 ? 255 : 0
            noise.data[i] = value; noise.data[i + 1] = value; noise.data[i + 2] = value
            noise.data[i + 3] = Math.round(grain * 1.15)
          }
          noiseContext.putImageData(noise, 0, 0)
          context.globalAlpha = .32
          context.globalCompositeOperation = 'overlay'
          context.drawImage(noiseCanvas, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight)
          context.globalCompositeOperation = 'source-over'
          context.globalAlpha = 1
        }
      }
      context.restore()
    }

    if (canvasFrame !== 'none') {
      context.save()
      context.strokeStyle = canvasFrameColor
      context.lineWidth = canvasFrameThickness * (width / 430)
      const frameInset = canvasFrameInset * (width / 430)
      if (canvasFrame === 'double') {
        const bandWidth = context.lineWidth / 2
        context.lineWidth = bandWidth
        context.strokeRect(frameInset + bandWidth / 2, frameInset + bandWidth / 2, width - frameInset * 2 - bandWidth, height - frameInset * 2 - bandWidth)
        context.strokeStyle = canvasFrameInnerColor
        context.strokeRect(frameInset + bandWidth * 1.5, frameInset + bandWidth * 1.5, width - frameInset * 2 - bandWidth * 3, height - frameInset * 2 - bandWidth * 3)
      } else if (canvasFrame === 'rounded') {
        context.beginPath()
        context.roundRect(frameInset + context.lineWidth / 2, frameInset + context.lineWidth / 2, width - frameInset * 2 - context.lineWidth, height - frameInset * 2 - context.lineWidth, 54)
        context.stroke()
      } else {
        context.strokeRect(frameInset + context.lineWidth / 2, frameInset + context.lineWidth / 2, width - frameInset * 2 - context.lineWidth, height - frameInset * 2 - context.lineWidth)
      }
      context.restore()
    }

    for (const sticker of stickers) { context.save(); context.translate(sticker.x / 100 * width, sticker.y / 100 * height); context.rotate(sticker.rotation * Math.PI / 180); context.font = `${sticker.size * (width / 430)}px Arial`; context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillText(sticker.value, 0, 0); context.restore() }

    if (textOverlay?.value.trim()) {
      context.save()
      context.font = `700 ${textOverlay.size * (width / 430)}px ${textOverlay.font}`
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

    if (clearOutsideFrame && canvasFrame !== 'none' && canvasFrameInset > 0) {
      const inset = canvasFrameInset * (width / 430)
      context.save()
      context.globalCompositeOperation = 'destination-out'
      context.fillRect(0, 0, width, inset)
      context.fillRect(0, height - inset, width, inset)
      context.fillRect(0, inset, inset, height - inset * 2)
      context.fillRect(width - inset, inset, inset, height - inset * 2)
      context.restore()
    }

    canvas.toBlob(async (blob) => {
      if (!blob) return
      const file = new File([blob], 'stories-studio-story.png', { type: 'image/png' })
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      const canShareFile = navigator.canShare?.({ files: [file] }) ?? isIOS
      if (navigator.share && (isIOS || canShareFile)) {
        try {
          await navigator.share({ files: [file], title: 'Stories Studio', text: 'Моя история' })
          return
        } catch (error) {
          if (error instanceof DOMException && error.name === 'AbortError') return
          console.error('Не удалось открыть меню «Поделиться»: ', error)
        }
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file.name
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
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
      <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}><defs><filter id="stories-tone-curve" colorInterpolationFilters="sRGB"><feComponentTransfer><feFuncR type="table" tableValues={toneCurveTable} /><feFuncG type="table" tableValues={toneCurveTable} /><feFuncB type="table" tableValues={toneCurveTable} /></feComponentTransfer></filter></defs></svg>
      <header className="header">
        <h1><button className="header-title-button" type="button" onClick={refreshApp}>Stories Studio</button></h1>
      </header>
      {!isOnline && (
        <div className="offline-notice" role="status">
          Нет подключения к интернету. Редактор продолжает работать, а изменения сохраняются на этом устройстве.
        </div>
      )}

      {!isAppInstalled && (installPrompt || isIosDevice) && (
        <section className="install-card" aria-label="Установка Stories Studio">
          <div className="install-card-copy">
            <strong>Stories Studio на телефоне</strong>
            <span>{isIosDevice ? 'Добавь приложение на главный экран для быстрого доступа.' : 'Установи приложение, чтобы открывать его отдельно от браузера.'}</span>
            {showIosInstallHelp && isIosDevice && <span className="install-help">В Safari нажми «Поделиться», затем выбери «На экран Домой».</span>}
          </div>
          {installPrompt
            ? <button className="install-button" onClick={() => void installApp()}>Установить</button>
            : <button className="install-button" onClick={() => setShowIosInstallHelp((value) => !value)}>{showIosInstallHelp ? 'Скрыть' : 'Как установить'}</button>}
        </section>
      )}

      <section className="welcome editor-welcome">
        <p className="eyebrow">CREATE SOMETHING BEAUTIFUL</p>
        <h2>Твоя история.<br />Твой стиль.</h2>
        <p className="description">Превращай любимые фотографии в красивые истории.</p>
        <button className="primary-button upload-primary-button" onClick={photos.length ? startNewStory : () => fileInputRef.current?.click()}>
          <svg className="upload-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /><path d="M15 7h4M17 5v4" /></svg>
          {photos.length ? 'Новая история' : 'Загрузить фотографии'}
        </button>
        <p className="upload-limit-hint">До 6 фотографий в одной истории</p>
        {!photos.length && (
          <div className="home-saved-projects" aria-label="Сохранённые проекты">
            <div className="home-saved-projects-heading">
              <span className="eyebrow">YOUR WORKSPACE</span>
              <h3>Мои проекты</h3>
              <p>Продолжи с того места, где остановилась.</p>
            </div>
            {savedProjects.length > 0 ? (
              <div className="home-saved-project-list">
                {savedProjects.map((project) => (
                  <button
                    className="home-saved-project"
                    key={project.id}
                    type="button"
                    onClick={() => { setSelectedSavedProjectId(project.id); void openSavedProject(project.id) }}
                  >
                    <span className="home-saved-project-icon" aria-hidden="true">✦</span>
                    <span className="home-saved-project-copy">
                      <strong>{project.name}</strong>
                      <small>Изменён {new Date(project.updatedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })}</small>
                    </span>
                    <span className="home-saved-project-arrow" aria-hidden="true">→</span>
                  </button>
                ))}
              </div>
            ) : <p className="home-saved-project-empty">Здесь появятся проекты, которые ты сохранишь в редакторе.</p>}
          </div>
        )}
        <input ref={fileInputRef} className="file-input" type="file" accept="image/*" multiple onChange={handlePhotoChange} aria-label="Выбрать фотографии" />
        {uploadNotice && !uploadModalOpen && <p className="upload-error" role="status">{uploadNotice}</p>}
      </section>

      {photos.length > 0 && (
        <section className="editor-workspace">
          <div className="editor-topline">
            <div className="editor-topline-title"><p className="eyebrow">STORY EDITOR</p><h3>Твоя история</h3></div>
            <div className="editor-photo-meta"><span className="editor-photo-count">{photos.length}/6</span><span className="editor-photo-name" title={selectedPhoto?.name}>{selectedPhoto?.name}</span></div>
          </div>

          <div className="editor-layout">
            <div className="preview-column">
              <div className="preview-switch" role="group" aria-label="Режим предпросмотра">
                <button className={previewMode === 'canvas' ? 'tool-option active' : 'tool-option'} onClick={() => setPreviewMode('canvas')}>Холст</button>
                <button className={previewMode === 'iphone' ? 'tool-option active' : 'tool-option'} onClick={() => setPreviewMode('iphone')}>iPhone</button>
              </div>
              <div className="preview-stage">
                {selectedPhoto && <aside className="photo-side-tools photo-scale-tools" aria-label="Масштаб фотографии">
                  <span className="side-tool-caption">МАСШТАБ</span>
                  <output className="side-tool-value">{Math.round(selectedPhoto.scale)}%</output>
                  <button className="side-tool-button" onClick={() => updateSelected({ scale: Math.min(1000, selectedPhoto.scale * 1.15) })} aria-label="Увеличить масштаб">＋</button>
                  <input className="vertical-zoom-slider" type="range" min="10" max="1000" value={selectedPhoto.scale} onChange={(event) => updateSelected({ scale: Number(event.target.value) })} aria-label="Масштаб фотографии" />
                  <button className="side-tool-button" onClick={() => updateSelected({ scale: Math.max(10, selectedPhoto.scale / 1.15) })} aria-label="Уменьшить масштаб">−</button>
                </aside>}
                <div className="preview-canvas-wrap">
              <div className={previewMode === 'iphone' ? 'iphone-frame' : 'plain-preview'}>
                {previewMode === 'iphone' && <div className="iphone-island" />}
                <div className="iphone-screen">
                  <div ref={storyCanvasRef} className={`story-canvas layout-${photos.length === 1 ? 'single' : layout} frame-none`} style={{ '--frame-size': `${frameThickness}px`, '--frame-color': frameColor, gap: layout === 'free' ? 0 : photoGap, gridTemplateColumns: layout === 'grid' ? getGridComposition(photos.length, template, 100, 100, 0).columns : undefined, gridTemplateRows: layout === 'grid' ? getGridComposition(photos.length, template, 100, 100, 0).rows : undefined } as React.CSSProperties}>
                    {photos.map((photo, index) => (
                      <button
                        type="button"
                        key={photo.id}
                        className={`canvas-photo ${selectedPhotoId === photo.id ? 'is-selected' : ''} photo-frame-${frameMode === 'all' ? frame : photo.frameStyle}`} style={{ zIndex: layout === 'stack' ? index + 1 : photo.layerOrder, gridColumn: layout === 'grid' ? getGridComposition(photos.length, template, 100, 100, 0).placements[index]?.column : undefined, gridRow: layout === 'grid' ? getGridComposition(photos.length, template, 100, 100, 0).placements[index]?.row : undefined, '--photo-frame-size': `${frameMode === 'all' ? frameThickness : photo.frameThickness}px`, '--photo-frame-color': frameMode === 'all' ? (photoOuterPreview ?? frameColor) : (selectedPhotoId === photo.id ? photoOuterPreview ?? photo.frameColor : photo.frameColor), '--photo-frame-inner-color': frameMode === 'all' ? (photoInnerPreview ?? frameInnerColor) : (selectedPhotoId === photo.id ? photoInnerPreview ?? photo.frameInnerColor : photo.frameInnerColor), '--free-x': `${photo.freeX}%`, '--free-y': `${photo.freeY}%`, '--photo-width': `${photo.width}%`, '--photo-height': `${photo.height}%`, '--free-base-x': `${(100 - Math.min(2, photos.length) * 46 - (Math.min(2, photos.length) - 1) * 3.25) / 2 + (index % Math.min(2, photos.length)) * 49.25 + 23 - 50}%`, '--free-base-y': `${(100 - Math.ceil(photos.length / Math.min(2, photos.length)) * 32 - (Math.ceil(photos.length / Math.min(2, photos.length)) - 1) * .73) / 2 + Math.floor(index / Math.min(2, photos.length)) * 32.73 + 16 - 50}%`, '--polaroid-bottom': `${(frameMode === 'all' ? frameThickness : photo.frameThickness) * (polaroidStyle === 'wide' ? 6 : polaroidStyle === 'compact' ? 2.5 : 4.2)}px` } as React.CSSProperties}
                        onClick={() => setSelectedPhotoId(photo.id)}
                        onPointerDown={(event) => handlePhotoPointerDown(event, photo)}
                        onPointerMove={handlePhotoPointerMove}
                        onPointerUp={handlePhotoPointerUp}
                        onPointerCancel={handlePhotoPointerUp}
                        aria-label={`Выбрать фото ${index + 1}: ${photo.name}. Перетаскивай, чтобы изменить кадрирование.`}
                      >
                        <div className="photo-image-viewport" onPointerDown={(event) => handleCropPointerDown(event, photo)} onPointerMove={handleCropPointerMove} onPointerUp={handleCropPointerUp} onPointerCancel={handleCropPointerUp}>
                          <img src={photo.url} alt={photo.name} draggable={false} style={{
                            filter: beforeAfter ? 'none' : [(frameMode === 'all' ? frame : photo.frameStyle) === 'polaroid' ? 'sepia(.22) contrast(1.04) saturate(.86)' : getStyleFilter(filterMode === 'all' ? selectedStyle : photo.filterStyle, filterMode === 'all' ? filterIntensity : photo.filterIntensity), `brightness(${brightness + (shadows + highlights) * .12}%)`, `blur(${blur + denoise * .012}px)`, `contrast(${contrast + sharpness * .12 + (highlights - shadows) * .1}%)`, `saturate(${saturation}%)`, `sepia(${Math.max(0, temperature) / 180})`, `hue-rotate(${(-temperature * .35) + (tint * .25) + hslHue}deg)`, `url(#stories-tone-curve)`, `saturate(${Math.max(0, 1 + hslSaturation / 100)})`, `brightness(${100 + hslLightness}%)`].join(' '),
                            position: 'absolute',
                            left: `calc(50% + ${photo.cropPositions[layout].x}%)`,
                            top: `calc(50% + ${photo.cropPositions[layout].y}%)`,
                            transform: `translate(-50%, -50%) rotate(${photo.rotation}deg) scale(${photo.scale / 100})`,
                          }} />
                          {!beforeAfter && (fade > 0 || vignette > 0) && <div className="photo-adjustment-overlay" style={{ backgroundImage: `linear-gradient(rgba(255,255,255,${fade / 100 * .42}), rgba(255,255,255,${fade / 100 * .42})), radial-gradient(ellipse at center, transparent ${100 - vignette * .62}%, rgba(20,15,12,${vignette / 100 * .78}) 100%)` }} />}
                          {!beforeAfter && grain > 0 && <div className="photo-grain-overlay" style={{ opacity: grain / 100 * .42 }} aria-hidden="true" />}
                        </div>

                        {layout === 'free' && <><span className="photo-resize-handle resize-nw" onPointerDown={(event) => handleResizePointerDown(event, photo, 'nw')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-n" onPointerDown={(event) => handleResizePointerDown(event, photo, 'n')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-ne" onPointerDown={(event) => handleResizePointerDown(event, photo, 'ne')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-e" onPointerDown={(event) => handleResizePointerDown(event, photo, 'e')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-se" onPointerDown={(event) => handleResizePointerDown(event, photo, 'se')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-s" onPointerDown={(event) => handleResizePointerDown(event, photo, 's')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-sw" onPointerDown={(event) => handleResizePointerDown(event, photo, 'sw')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-resize-handle resize-w" onPointerDown={(event) => handleResizePointerDown(event, photo, 'w')} onPointerMove={handleResizePointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp} /><span className="photo-move-handle" role="button" aria-label="Переместить фотографию" onPointerDown={(event) => handleFreePhotoPointerDown(event, photo)} onPointerMove={handleFreePhotoPointerMove} onPointerUp={handlePhotoPointerUp} onPointerCancel={handlePhotoPointerUp}>✥</span></>}
                        <span className={`photo-selection-label ${selectedPhotoId === photo.id ? 'selected' : ''}`}>Фото {index + 1}{selectedPhotoId === photo.id ? ' · выбрано' : ''}</span>
                      </button>
                    ))}
                    {clearOutsideFrame && canvasFrame !== 'none' && canvasFrameInset > 0 && <div className="canvas-clear-mask" style={{ '--clear-inset': `${canvasFrameInset}px` } as React.CSSProperties} aria-hidden="true"><span /><span /><span /><span /></div>}
                    {canvasFrame !== 'none' && <div className={`canvas-frame-overlay canvas-frame-${canvasFrame}`} style={{ '--canvas-frame-color': canvasOuterPreview ?? canvasFrameColor, '--canvas-frame-inner-color': canvasInnerPreview ?? canvasFrameInnerColor, '--canvas-frame-size': `${canvasFrameThickness}px`, '--canvas-frame-inset': `${canvasFrameInset}px` } as React.CSSProperties} />}
                    {textOverlay && textOverlay.value.trim() && <div className="story-text-overlay" style={{ left: `${textOverlay.x}%`, top: `${textOverlay.y}%`, fontFamily: textOverlay.font, fontSize: `${textOverlay.size}px`, fontWeight: 700, color: textColorPreview ?? textOverlay.color, opacity: textOverlay.opacity / 100, textAlign: textOverlay.align, WebkitTextStroke: `${textOverlay.outlineWidth}px ${textOutlinePreview ?? textOverlay.outlineColor}` }} onPointerDown={handleTextPointerDown} onPointerMove={handleTextPointerMove} onPointerUp={handleTextPointerUp} onPointerCancel={handleTextPointerUp}>{textOverlay.value}</div>}
                    {stickers.map((sticker) => <div key={sticker.id} className={`story-sticker ${selectedStickerId === sticker.id ? 'selected' : ''}`} style={{ left: `${sticker.x}%`, top: `${sticker.y}%`, fontSize: `${sticker.size}px`, transform: `translate(-50%, -50%) rotate(${sticker.rotation}deg)` }} onPointerDown={(event) => handleStickerPointerDown(event, sticker)} onPointerMove={(event) => handleStickerPointerMove(event, sticker)} onPointerUp={(event) => event.currentTarget.releasePointerCapture(event.pointerId)} onPointerCancel={(event) => event.currentTarget.releasePointerCapture(event.pointerId)}>{sticker.value}</div>)}
                    {photos.length === 0 && stickers.length === 0 && <span>Твоя история 9:16</span>}
                  </div>
                </div>
              </div>
                </div>
                {selectedPhoto && <aside className="photo-side-tools photo-edit-tools" aria-label="Действия с фотографией">
                  <button className="side-tool-button" onClick={() => fileInputRef.current?.click()} disabled={photos.length >= 6} aria-label="Добавить фото" title="Добавить фото">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                  </button>
                  <button className="side-tool-button" onClick={() => updateSelected({ rotation: selectedPhoto.rotation - 90 })} aria-label="Повернуть фото на 90 градусов" title="Повернуть на 90°">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7H3V3M3.5 7A9 9 0 1 1 3 12" /><path d="M12 7v5l3 2" /></svg>
                  </button>
                  <button className="side-tool-button side-tool-danger" onClick={removeSelected} aria-label="Удалить фото" title="Удалить">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5" /></svg>
                  </button>
                  <span className="side-tool-divider" />
                  <button className="side-tool-button" onClick={undoCorrection} disabled={historyIndex <= 0} aria-label="Отменить коррекцию" title="Отменить">↶</button>
                  <button className="side-tool-button" onClick={redoCorrection} disabled={historyIndex >= historySize - 1} aria-label="Повторить коррекцию" title="Повторить">↷</button>
                  <button type="button" className="side-tool-button" onPointerDown={() => setBeforeAfter(true)} onPointerUp={() => setBeforeAfter(false)} onPointerLeave={() => setBeforeAfter(false)} onPointerCancel={() => setBeforeAfter(false)} onKeyDown={(event) => { if (event.key === ' ' || event.key === 'Enter') setBeforeAfter(true) }} onKeyUp={() => setBeforeAfter(false)} onBlur={() => setBeforeAfter(false)} aria-label="Удерживай, чтобы показать оригинал" title="Удерживай, чтобы показать оригинал">Оригинал</button>
                  <span className="side-tool-divider" />
                  <button className="side-tool-button side-tool-export" onClick={exportStory} aria-label="Экспортировать историю в PNG" title="Экспорт PNG">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" /></svg>
                  </button>
                </aside>}
              </div>
            </div>
          </div>

          <aside className="editor-tools">
          <details onToggle={(event) => { if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }} className="tool-section">
                <summary><span>Рамка</span><span className="panel-chevron" aria-hidden="true">⌄</span></summary>
                <div className="frame-mode-row">
                  <button className={framePanelMode === 'canvas' ? 'tool-option active' : 'tool-option'} onClick={() => setFramePanelMode('canvas')}>Общая</button>
                  <button className={framePanelMode === 'all' ? 'tool-option active' : 'tool-option'} onClick={() => { setFramePanelMode('all'); setFrameMode('all') }} disabled={photos.length <= 1}>Ко всем фото</button>
                  <button className={framePanelMode === 'selected' ? 'tool-option active' : 'tool-option'} onClick={() => { setFramePanelMode('selected'); setFrameMode('selected') }} disabled={photos.length <= 1 || !selectedPhoto}>К выбранному</button>
                </div>
                <div className="frame-settings-grid">
                <label className="range-control frame-type-control"><strong>Вид</strong>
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
                  <span className="frame-inline-explainer">{framePanelMode === 'canvas' ? 'Общая рамка охватывает холст и все фотографии.' : framePanelMode === 'all' ? 'Одинаковая рамка для всех фотографий.' : 'Рамка только для выбранной фотографии.'}</span>
                </label>
                {framePanelMode === 'canvas' ? <>
                  {canvasFrame !== 'none' && <>
                    <label className="range-control">Толщина <output>{canvasFrameThickness}px</output><input type="range" min="2" max="60" value={canvasFrameThickness} onChange={(event) => setCanvasFrameThickness(Number(event.target.value))} /></label>
                    <ColorControl label="Внешний цвет" value={canvasFrameColor} onChange={setCanvasFrameColor} onPreview={setCanvasOuterPreview} className="frame-color-control" />
                    {canvasFrame === 'double' && <ColorControl label="Внутренний цвет" value={canvasFrameInnerColor} onChange={setCanvasFrameInnerColor} onPreview={setCanvasInnerPreview} className="frame-color-control" />}
                    <label className="range-control">Отступ от края холста <output>{canvasFrameInset}px</output><input type="range" min="0" max="48" value={canvasFrameInset} onChange={(event) => setCanvasFrameInset(Number(event.target.value))} /></label>
                    <label className="frame-clear-toggle"><input type="checkbox" checked={clearOutsideFrame} onChange={(event) => setClearOutsideFrame(event.target.checked)} /> Делать область за рамкой прозрачной</label>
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
              </details>

              <details onToggle={(event) => { if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }} className="tool-section">
                <summary>Фильтры<span className="panel-chevron" aria-hidden="true">⌄</span></summary>
                <div className="tool-options filter-mode-options">
                  <label className="filter-all-checkbox"><input type="checkbox" checked={filterMode === 'all'} onChange={(event) => setFilterMode(event.target.checked ? 'all' : 'selected')} disabled={photos.length <= 1} /> Ко всем фото</label>
                  <button className={filterMode === 'selected' ? 'tool-option active' : 'tool-option'} onClick={() => setFilterMode('selected')} disabled={photos.length <= 1 || !selectedPhoto}>К выбранному</button>
                </div>
                <label className="range-control">Вариант фильтра
                  <select className="font-select" value={activeFilterStyle ?? ''} onChange={(event) => applyFilterStyle((event.target.value || null) as StyleId | null)}>
                    <option value="">Без фильтра</option>
                    {styles.map((style) => <option key={style.id} value={style.id}>{style.name} · {style.description}</option>)}
                  </select>
                </label>
                {activeFilterStyle && <label className="range-control">Интенсивность <output>{activeFilterIntensity}%</output><input type="range" min="0" max="100" value={activeFilterIntensity} onChange={(event) => applyFilterIntensity(Number(event.target.value))} /></label>}
              </details>

              <details onToggle={(event) => { if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }} className="tool-section">
                <summary>Эффекты<span className="panel-chevron" aria-hidden="true">⌄</span></summary>
                <div className="filter-adjustments">
                  <strong>Ручная коррекция</strong>
                  <label className="range-control">Яркость <output>{brightness}%</output><input type="range" min="50" max="150" value={brightness} onChange={(event) => setBrightness(Number(event.target.value))} /></label>
                  <label className="range-control">Размытие <output>{blur}px</output><input type="range" min="0" max="8" step=".5" value={blur} onChange={(event) => setBlur(Number(event.target.value))} /></label>
                  <label className="range-control">Контраст <output>{contrast}%</output><input type="range" min="50" max="150" value={contrast} onChange={(event) => setContrast(Number(event.target.value))} /></label>
                  <label className="range-control">Насыщенность <output>{saturation}%</output><input type="range" min="0" max="180" value={saturation} onChange={(event) => setSaturation(Number(event.target.value))} /></label>
                  <label className="range-control">Температура <output>{temperature > 0 ? '+' : ''}{temperature}</output><input type="range" min="-50" max="50" value={temperature} onChange={(event) => setTemperature(Number(event.target.value))} /></label>
                  <label className="range-control">Оттенок <output>{tint > 0 ? '+' : ''}{tint}</output><input type="range" min="-50" max="50" value={tint} onChange={(event) => setTint(Number(event.target.value))} /></label>
                  <label className="range-control">Выцветание <output>{fade}%</output><input type="range" min="0" max="100" value={fade} onChange={(event) => setFade(Number(event.target.value))} /></label>
                  <label className="range-control">Светлые участки <output>{highlights > 0 ? '+' : ''}{highlights}</output><input type="range" min="-50" max="50" value={highlights} onChange={(event) => setHighlights(Number(event.target.value))} /></label>
                  <label className="range-control">Тени <output>{shadows > 0 ? '+' : ''}{shadows}</output><input type="range" min="-50" max="50" value={shadows} onChange={(event) => setShadows(Number(event.target.value))} /></label>
                  <label className="range-control">Виньетка <output>{vignette}%</output><input type="range" min="0" max="100" value={vignette} onChange={(event) => setVignette(Number(event.target.value))} /></label>
                  <strong>HSL · Общая коррекция цвета</strong>
                  <label className="range-control">Оттенок <output>{hslHue > 0 ? '+' : ''}{hslHue}°</output><input type="range" min="-180" max="180" value={hslHue} onChange={(event) => setHslHue(Number(event.target.value))} /></label>
                  <label className="range-control">Насыщенность HSL <output>{hslSaturation > 0 ? '+' : ''}{hslSaturation}</output><input type="range" min="-100" max="100" value={hslSaturation} onChange={(event) => setHslSaturation(Number(event.target.value))} /></label>
                  <label className="range-control">Светлота HSL <output>{hslLightness > 0 ? '+' : ''}{hslLightness}</output><input type="range" min="-50" max="50" value={hslLightness} onChange={(event) => setHslLightness(Number(event.target.value))} /></label>
                  <strong>Тоновые кривые</strong>
                  <label className="range-control">Тени <output>{curveShadows > 0 ? '+' : ''}{curveShadows}</output><input type="range" min="-80" max="80" value={curveShadows} onChange={(event) => setCurveShadows(Number(event.target.value))} /></label>
                  <label className="range-control">Средние тона <output>{curveMidtones > 0 ? '+' : ''}{curveMidtones}</output><input type="range" min="-80" max="80" value={curveMidtones} onChange={(event) => setCurveMidtones(Number(event.target.value))} /></label>
                  <label className="range-control">Света <output>{curveHighlights > 0 ? '+' : ''}{curveHighlights}</output><input type="range" min="-80" max="80" value={curveHighlights} onChange={(event) => setCurveHighlights(Number(event.target.value))} /></label>
                  <strong>Детализация</strong>
                  <label className="range-control">Зернистость <output>{grain}%</output><input type="range" min="0" max="100" value={grain} onChange={(event) => setGrain(Number(event.target.value))} /></label>
                  <label className="range-control">Резкость <output>{sharpness}%</output><input type="range" min="0" max="100" value={sharpness} onChange={(event) => setSharpness(Number(event.target.value))} /></label>
                  <label className="range-control">Шумоподавление <output>{denoise}%</output><input type="range" min="0" max="100" value={denoise} onChange={(event) => setDenoise(Number(event.target.value))} /></label>
                  <button className="tool-option" onClick={() => { setBrightness(100); setBlur(0); setContrast(100); setSaturation(100); setTemperature(0); setTint(0); setFade(0); setHighlights(0); setShadows(0); setVignette(0); setGrain(0); setSharpness(0); setDenoise(0); setHslHue(0); setHslSaturation(0); setHslLightness(0); setCurveShadows(0); setCurveMidtones(0); setCurveHighlights(0) }}>Сбросить коррекцию</button>
                </div>
              </details>

              <details onToggle={(event) => { if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }} className={`tool-section ${photos.length <= 1 ? 'tool-section-disabled' : ''}`} onToggle={(event) => { if (photos.length <= 1) { event.currentTarget.open = false; return } if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }}>
                <summary aria-disabled={photos.length <= 1}>Коллаж<span className="panel-chevron" aria-hidden="true">⌄</span></summary>
                <div className="tool-options">
                  <button className={layout === 'grid' ? 'tool-option active' : 'tool-option'} onClick={() => setLayout('grid')}>Сетка</button>
                  <button className={layout === 'stack' ? 'tool-option active' : 'tool-option'} onClick={() => setLayout('stack')} disabled={photos.length <= 1}>Стопка</button>
                  <button className={layout === 'free' ? 'tool-option active' : 'tool-option'} onClick={() => setLayout('free')} disabled={photos.length <= 1}>Свободно</button>
                </div>
                <label className={`range-control ${photos.length < 2 || layout === 'free' ? 'control-disabled' : ''}`}>
                  <span>Расстояние между фото <output>{photoGap}px</output></span>
                  <input type="range" min="0" max="30" step="1" value={photoGap} disabled={photos.length < 2 || layout === 'free'} onChange={(event) => setPhotoGap(Number(event.target.value))} />
                </label>
              </details>
              <details onToggle={(event) => { if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }} className={`tool-section ${photos.length < 2 || layout !== 'grid' ? 'tool-section-disabled' : ''}`}>
                <summary>Шаблон<span className="panel-chevron" aria-hidden="true">⌄</span></summary>
                <div className="tool-options">
                  <button className={template === 'classic' ? 'tool-option active' : 'tool-option'} onClick={() => setTemplate('classic')} disabled={layout !== 'grid' || photos.length < 2}>Равные фото</button>
                  <button className={template === 'focus' ? 'tool-option active' : 'tool-option'} onClick={() => setTemplate('focus')} disabled={layout !== 'grid' || photos.length < 2}>Главное фото</button>
                  <button className={template === 'editorial' ? 'tool-option active' : 'tool-option'} onClick={() => setTemplate('editorial')} disabled={layout !== 'grid' || photos.length < 2}>Журнал</button>
                </div>
                {photos.length < 2
                  ? <p className="position-hint template-hint">Шаблоны композиции доступны для историй из двух и более фотографий.</p>
                  : <p className="position-hint template-hint">Шаблоны доступны в режиме «Сетка». Они меняют только расположение фотографий.</p>}
              </details>

    
              <details onToggle={(event) => { if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }} className="tool-section text-tool-section">
                <summary>Текст<span className="panel-chevron" aria-hidden="true">⌄</span></summary>
                {!textOverlay ? <button className="tool-option" onClick={() => setTextOverlay({ value: 'Твоя надпись', font: textFonts[0].value, size: 48, color: '#000000', opacity: 100, outlineColor: '#ffffff', outlineWidth: 0, x: 50, y: 50, align: 'center' })}>＋ Добавить текст</button> : <>
                  <textarea className="story-text-input" value={textOverlay.value} onFocus={() => { if (textOverlay.value === 'Твоя надпись') setTextOverlay({ ...textOverlay, value: '' }) }} onChange={(event) => setTextOverlay({ ...textOverlay, value: event.target.value })} placeholder="Напиши что-нибудь..." rows={3} />
                  <label className="range-control">Шрифт<select className="font-select font-preview-select" value={textOverlay.font} style={{ fontFamily: textOverlay.font, fontWeight: 700, fontSize: '15px' }} onChange={(event) => setTextOverlay({ ...textOverlay, font: event.target.value })}>{textFonts.map((font) => <option key={font.label} value={font.value} style={{ fontFamily: font.value, fontWeight: 700, fontSize: '15px' }}>{font.label}</option>)}</select></label>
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
              </details>
              <details onToggle={(event) => { if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }} className="tool-section sticker-library"><summary>Стикеры<span className="panel-chevron" aria-hidden="true">⌄</span></summary>
                <input className="story-text-input sticker-search" value={stickerSearch} onChange={(event) => setStickerSearch(event.target.value)} placeholder="Поиск элементов..." />
                <div className="tool-options sticker-library-tabs"><button className={!showStickerFavorites ? 'tool-option active' : 'tool-option'} onClick={() => setShowStickerFavorites(false)}>Категории</button><button className={showStickerFavorites ? 'tool-option active' : 'tool-option'} onClick={() => setShowStickerFavorites(true)}>♡ Избранное ({stickerFavorites.length})</button></div>
                {!showStickerFavorites && !stickerSearch && <div className="sticker-category-list">{stickerCategories.map((category) => <button key={category.id} className={stickerCategory === category.id ? 'tool-option active' : 'tool-option'} onClick={() => setStickerCategory(category.id)}>{category.icon} {category.name}</button>)}</div>}
                {stickerCategories.filter((category) => showStickerFavorites ? true : stickerSearch ? true : category.id === stickerCategory).map((category) => <div key={category.id}>{category.groups.map((group) => { const items = group.items.filter((item) => (!showStickerFavorites || stickerFavorites.includes(item)) && (!stickerSearch || item.toLowerCase().includes(stickerSearch.toLowerCase()))); if (!items.length) return null; return <div key={group.id}><p className="position-hint">{group.name}</p><div className="sticker-glyph-grid">{items.map((item, index) => <div className="sticker-glyph-cell" key={item + index}><button className="sticker-glyph" onClick={() => addSticker(item)}>{item}</button><button className={stickerFavorites.includes(item) ? 'sticker-favorite active' : 'sticker-favorite'} onClick={() => setStickerFavorites((current) => current.includes(item) ? current.filter((value) => value !== item) : [...current, item])}>♡</button></div>)}</div></div> })}</div>)}
                {showStickerFavorites && stickerFavorites.length === 0 && <p className="position-hint">Пока пусто. Добавляй элементы в избранное кнопкой ♡.</p>}
                {selectedStickerId !== null && stickers.some((item) => item.id === selectedStickerId) && <><label className="range-control">Размер <output>{stickers.find((item) => item.id === selectedStickerId)?.size}px</output><input type="range" min="18" max="180" value={stickers.find((item) => item.id === selectedStickerId)?.size ?? 54} onChange={(event) => updateSticker(selectedStickerId, { size: Number(event.target.value) })} /></label><div className="tool-options"><button className="tool-option" onClick={() => updateSticker(selectedStickerId, { rotation: (stickers.find((item) => item.id === selectedStickerId)?.rotation ?? 0) + 15 })}>↻ Повернуть</button><button className="tool-option danger-option" onClick={() => { setStickers((current) => current.filter((item) => item.id !== selectedStickerId)); setSelectedStickerId(null) }}>Удалить элемент</button></div></>}</details>

              {selectedPhoto && <details onToggle={(event) => { if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }} className={`tool-section ${photos.length <= 1 ? 'tool-section-disabled' : ''}`} onToggle={(event) => { if (photos.length <= 1) { event.currentTarget.open = false; return } if (event.currentTarget.open) event.currentTarget.parentElement?.querySelectorAll<HTMLDetailsElement>('details.tool-section[open]').forEach((panel) => { if (panel !== event.currentTarget) panel.open = false }) }}>
                <summary aria-disabled={photos.length <= 1}>Слои<span className="panel-chevron" aria-hidden="true">⌄</span></summary>
                <p className="position-hint">{selectedPhotoOverlaps ? 'Фотографии перекрываются. Можно изменить порядок наложения.' : 'Управление слоями станет доступно, когда фотографии будут перекрываться.'}</p>
                <div className="tool-options">
                  <button className="tool-option" onClick={() => setPhotos((current) => { const overlappingIds = new Set(overlappingPhotos.map((photo) => photo.id)); const max = Math.max(selectedPhoto.layerOrder, ...current.filter((photo) => overlappingIds.has(photo.id)).map((photo) => photo.layerOrder)); return current.map((photo) => photo.id === selectedPhoto.id ? { ...photo, layerOrder: max + 1 } : photo) })} disabled={!selectedPhotoOverlaps || overlappingPhotos.every((photo) => selectedPhoto.layerOrder > photo.layerOrder)}>↑ На передний план</button>
                  <button className="tool-option" onClick={() => setPhotos((current) => { const overlappingIds = new Set(overlappingPhotos.map((photo) => photo.id)); const ordered = [...current].sort((a, b) => a.layerOrder - b.layerOrder).filter((photo) => photo.id !== selectedPhoto.id); const firstOverlap = ordered.findIndex((photo) => overlappingIds.has(photo.id)); ordered.splice(firstOverlap < 0 ? 0 : firstOverlap, 0, current.find((photo) => photo.id === selectedPhoto.id)!); const layerById = new Map(ordered.map((photo, index) => [photo.id, index])); return current.map((photo) => ({ ...photo, layerOrder: layerById.get(photo.id) ?? photo.layerOrder })) })} disabled={!selectedPhotoOverlaps || overlappingPhotos.every((photo) => selectedPhoto.layerOrder < photo.layerOrder)}>↓ На задний план</button>
                </div>
              </details>}

              
            </aside>
          <div className="project-manager">
            <strong className="project-manager-title">Мои проекты</strong>
            <div className="project-manager-actions">
              <button className="project-icon-button" onClick={saveNamedCurrentProject} aria-label="Сохранить проект" title="Сохранить проект">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h12l4 4v14H3V3h2Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/></svg>
              </button>
              <select className="font-select project-select" aria-label="Выбрать сохранённый проект" value={selectedSavedProjectId} onFocus={refreshSavedProjects} onChange={(event) => { setSelectedSavedProjectId(event.target.value); if (event.target.value) openSavedProject(event.target.value) }}>
                <option value="" disabled hidden>Выберите сохранённый проект...</option>
                {savedProjects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
              <button className="project-icon-button" onClick={renameSavedProject} disabled={!selectedSavedProjectId} aria-label="Переименовать проект" title="Переименовать">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5M4 20l4.2-.9L19 8.3a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z"/></svg>
              </button>
              <button className="project-icon-button project-icon-danger" onClick={removeSavedProject} disabled={!selectedSavedProjectId} aria-label="Удалить проект" title="Удалить">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>
              </button>
            </div>
          </div>
        </section>
      )}

      {uploadModalOpen && <div className="upload-modal-backdrop" role="presentation" onClick={() => setUploadModalOpen(false)}><div className="upload-modal" role="alertdialog" aria-modal="true" aria-labelledby="upload-modal-title" onClick={(event) => event.stopPropagation()}><h3 id="upload-modal-title">Максимум 6 фотографий</h3><p>{uploadNotice}</p><button className="upload-modal-button" onClick={() => { setUploadModalOpen(false); setUploadNotice('') }}>Понятно</button></div></div>}

      <footer className="site-footer">
        <div className="site-footer-brand">
          <p>Создавай истории, сохраняй моменты, экспериментируй со стилем.</p>
        </div>
        <div className="site-footer-bottom">
          <span>© 2026 Stories Studio <span className="site-footer-author">by marinamaidon</span></span>
          <span className="site-footer-tagline">Made for your creativity.</span>
        </div>
      </footer>
    </main>
  )
}

export default App
