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
type PhotoItem = { id: number; url: string; name: string; rotation: number; scale: number; positionX: number; positionY: number; filterStyle: StyleId | null; filterIntensity: number }
type TextOverlay = { value: string; font: string; size: number; color: string; opacity: number; x: number; y: number; align: 'left' | 'center' | 'right' }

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
  { label: 'Playfair Display', value: "'Playfair Display', Georgia, serif" },
  { label: 'Cormorant', value: "'Cormorant Garamond', Georgia, serif" },
  { label: 'Caveat', value: "'Caveat', cursive" },
  { label: 'Montserrat', value: "'Montserrat', Arial, sans-serif" },
  { label: 'DM Sans', value: "'DM Sans', Arial, sans-serif" },
]
const framePalette = ['#242321', '#f7f2e9', '#c77b68', '#b7a0bd', '#8e9b82', '#d5a84f', '#7d91a8', '#ffffff']

function hexToRgba(hex: string, alpha: number) {
  const value = hex.replace('#', '')
  const red = parseInt(value.slice(0, 2), 16)
  const green = parseInt(value.slice(2, 4), 16)
  const blue = parseInt(value.slice(4, 6), 16)
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`
}

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [selectedPhotoId, setSelectedPhotoId] = useState<number | null>(null)
  const [selectedStyle, setSelectedStyle] = useState<StyleId | null>(null)
  const [filterIntensity, setFilterIntensity] = useState(70)
  const [filterMode, setFilterMode] = useState<'all' | 'selected'>('all')
  const [layout, setLayout] = useState<'free' | 'grid' | 'stack'>('grid')
  const [frame, setFrame] = useState<'none' | 'white' | 'black' | 'cream' | 'color' | 'double' | 'rounded' | 'film' | 'polaroid'>('none')
  const [frameColor, setFrameColor] = useState('#c77b68')
  const [frameIntensity, setFrameIntensity] = useState(100)
  const [frameThickness, setFrameThickness] = useState(14)
  const [polaroidStyle, setPolaroidStyle] = useState<'classic' | 'wide' | 'compact'>('classic')
  const [textOverlay, setTextOverlay] = useState<TextOverlay | null>(null)

  const photosRef = useRef<PhotoItem[]>([])
  const dragRef = useRef<{ id: number; pointerX: number; pointerY: number; positionX: number; positionY: number; rotation: number } | null>(null)
  const textDragRef = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null)
  photosRef.current = photos
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.url)), [])

  const selectedPhoto = photos.find((photo) => photo.id === selectedPhotoId) ?? null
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
    const additions = files.slice(0, Math.max(0, 6 - photos.length)).map((file) => ({
      id: Date.now() + Math.random(),
      url: URL.createObjectURL(file),
      name: file.name,
      rotation: 0,
      scale: 100,
      positionX: 50,
      positionY: 50,
      filterStyle: null,
      filterIntensity: 70,
    }))
    setPhotos((current) => [...current, ...additions])
    if (additions[0]) setSelectedPhotoId(additions[0].id)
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
      pointerX: event.clientX,
      pointerY: event.clientY,
      positionX: photo.positionX,
      positionY: photo.positionY,
      rotation: photo.rotation,
    }
  }

  function handlePhotoPointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const screenX = ((event.clientX - drag.pointerX) / bounds.width) * 100
    const screenY = ((event.clientY - drag.pointerY) / bounds.height) * 100
    const angle = (drag.rotation * Math.PI) / 180
    const deltaX = screenX * Math.cos(angle) + screenY * Math.sin(angle)
    const deltaY = -screenX * Math.sin(angle) + screenY * Math.cos(angle)
    setPhotos((current) => current.map((photo) => photo.id === drag.id ? {
      ...photo,
      positionX: Math.max(0, Math.min(100, drag.positionX - deltaX)),
      positionY: Math.max(0, Math.min(100, drag.positionY - deltaY)),
    } : photo))
  }

  function handlePhotoPointerUp() {
    dragRef.current = null
  }

  function handleTextPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!textOverlay) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    textDragRef.current = { pointerX: event.clientX, pointerY: event.clientY, x: textOverlay.x, y: textOverlay.y }
  }

  function handleTextPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = textDragRef.current
    if (!drag || !textOverlay) return
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect()
    if (!bounds) return
    setTextOverlay({
      ...textOverlay,
      x: Math.max(5, Math.min(95, drag.x + ((event.clientX - drag.pointerX) / bounds.width) * 100)),
      y: Math.max(5, Math.min(95, drag.y + ((event.clientY - drag.pointerY) / bounds.height) * 100)),
    })
  }

  function handleTextPointerUp() {
    textDragRef.current = null
  }

  function removeSelected() {
    if (!selectedPhoto) return
    URL.revokeObjectURL(selectedPhoto.url)
    const remaining = photos.filter((photo) => photo.id !== selectedPhoto.id)
    setPhotos(remaining)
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
        <button className="primary-button" onClick={() => fileInputRef.current?.click()}>
          {photos.length ? 'Добавить фотографии' : 'Загрузить фотографии'}
        </button>
        <input ref={fileInputRef} className="file-input" type="file" accept="image/*" multiple onChange={handlePhotoChange} aria-label="Выбрать фотографии" />
        <p className="upload-hint">Можно добавить до 6 фотографий в одну историю.</p>
      </section>

      {photos.length > 0 && (
        <section className="editor-workspace">
          <div className="editor-topline">
            <div><p className="eyebrow">STORY EDITOR</p><h3>Твоя история</h3></div>
            <span>{photos.length} / 6 фото</span>
          </div>
          <div className="editor-layout">
            <div className={`story-canvas layout-${photos.length === 1 ? 'single' : layout} frame-${frame} polaroid-${polaroidStyle}`} style={{ '--frame-size': `${frameThickness}px`, ...(frame === 'color' ? { backgroundColor: hexToRgba(frameColor, frameIntensity / 100) } : {}) } as React.CSSProperties}>
              {photos.map((photo, index) => (
                <button
                  type="button"
                  key={photo.id}
                  className={`canvas-photo ${selectedPhotoId === photo.id ? 'is-selected' : ''}`}
                  onClick={() => setSelectedPhotoId(photo.id)}
                  onPointerDown={(event) => handlePhotoPointerDown(event, photo)}
                  onPointerMove={handlePhotoPointerMove}
                  onPointerUp={handlePhotoPointerUp}
                  onPointerCancel={handlePhotoPointerUp}
                  aria-label={`Выбрать фото ${index + 1}: ${photo.name}. Перетаскивай, чтобы изменить кадрирование.`}
                >
                  <img src={photo.url} alt={photo.name} draggable={false} style={{
                    filter: getStyleFilter(filterMode === 'all' ? selectedStyle : photo.filterStyle, filterMode === 'all' ? filterIntensity : photo.filterIntensity),
                    objectPosition: `${photo.positionX}% ${photo.positionY}%`,
                    transform: `rotate(${photo.rotation}deg) scale(${photo.scale / 100})`,
                  }} />
                  {selectedPhotoId === photo.id && <span className="photo-selection-label">Выбрано</span>}
                </button>
              ))}
              {textOverlay && textOverlay.value.trim() && <div className="story-text-overlay" style={{ left: `${textOverlay.x}%`, top: `${textOverlay.y}%`, fontFamily: textOverlay.font, fontSize: `${textOverlay.size}px`, color: textOverlay.color, opacity: textOverlay.opacity / 100, textAlign: textOverlay.align }} onPointerDown={handleTextPointerDown} onPointerMove={handleTextPointerMove} onPointerUp={handleTextPointerUp} onPointerCancel={handleTextPointerUp}>{textOverlay.value}</div>}
              {photos.length === 0 && <span>Твоя история 9:16</span>}
            </div>

            <aside className="editor-tools">
              <div className="tool-section">
                <h4>Макет коллажа</h4>
                <div className="tool-options">
                  <button className={layout === 'grid' ? 'tool-option active' : 'tool-option'} onClick={() => setLayout('grid')}>Сетка</button>
                  <button className={layout === 'stack' ? 'tool-option active' : 'tool-option'} onClick={() => setLayout('stack')}>Стопка</button>
                  <button className={layout === 'free' ? 'tool-option active' : 'tool-option'} onClick={() => setLayout('free')}>Свободно</button>
                </div>
              </div>

              <div className="tool-section">
                <h4>Фильтр</h4>
                <div className="tool-options filter-mode-options">
                  <button className={filterMode === 'all' ? 'tool-option active' : 'tool-option'} onClick={() => setFilterMode('all')}>Ко всем фото</button>
                  <button className={filterMode === 'selected' ? 'tool-option active' : 'tool-option'} onClick={() => setFilterMode('selected')} disabled={!selectedPhoto}>К выбранному</button>
                </div>
                <div className="tool-options filter-options">
                  {styles.map((style) => <button key={style.id} className={activeFilterStyle === style.id ? 'tool-option active' : 'tool-option'} onClick={() => applyFilterStyle(style.id)}>{style.name}</button>)}
                  <button className={!activeFilterStyle ? 'tool-option active' : 'tool-option'} onClick={() => applyFilterStyle(null)}>Без фильтра</button>
                </div>
                {activeFilterStyle && <label className="range-control">Интенсивность <output>{activeFilterIntensity}%</output><input type="range" min="0" max="100" value={activeFilterIntensity} onChange={(event) => applyFilterIntensity(Number(event.target.value))} /></label>}
              </div>

              <div className="tool-section">
                <h4>Рамка</h4>
                <div className="tool-options">
                  <button className={frame === 'none' ? 'tool-option active' : 'tool-option'} onClick={() => setFrame('none')}>Нет</button>
                  <button className={frame === 'white' ? 'tool-option active' : 'tool-option'} onClick={() => setFrame('white')}>Белая</button>
                  <button className={frame === 'black' ? 'tool-option active' : 'tool-option'} onClick={() => setFrame('black')}>Чёрная</button>
                  <button className={frame === 'cream' ? 'tool-option active' : 'tool-option'} onClick={() => setFrame('cream')}>Кремовая</button>
                  <button className={frame === 'color' ? 'tool-option active' : 'tool-option'} onClick={() => setFrame('color')}>Цветная</button>
                  <button className={frame === 'double' ? 'tool-option active' : 'tool-option'} onClick={() => setFrame('double')}>Двойная</button>
                  <button className={frame === 'rounded' ? 'tool-option active' : 'tool-option'} onClick={() => setFrame('rounded')}>Скруглённая</button>
                  <button className={frame === 'film' ? 'tool-option active' : 'tool-option'} onClick={() => setFrame('film')}>Film</button>
                  <button className={frame === 'polaroid' ? 'tool-option active' : 'tool-option'} onClick={() => setFrame('polaroid')}>Polaroid</button>
                </div>
                {frame !== 'none' && <>
                  <label className="range-control">Толщина рамки <output>{frameThickness}px</output><input type="range" min="2" max="42" value={frameThickness} onChange={(event) => setFrameThickness(Number(event.target.value))} /></label>
                </>}
                {frame === 'polaroid' && <>
                  <p className="palette-label">Вариант Polaroid</p>
                  <div className="tool-options">
                    <button className={polaroidStyle === 'classic' ? 'tool-option active' : 'tool-option'} onClick={() => setPolaroidStyle('classic')}>Классика</button>
                    <button className={polaroidStyle === 'wide' ? 'tool-option active' : 'tool-option'} onClick={() => setPolaroidStyle('wide')}>Широкое поле</button>
                    <button className={polaroidStyle === 'compact' ? 'tool-option active' : 'tool-option'} onClick={() => setPolaroidStyle('compact')}>Компактная</button>
                  </div>
                </>}
                {frame === 'color' && <>
                  <p className="palette-label">Цвет рамки</p>
                  <div className="frame-palette">
                    {framePalette.map((color) => <button key={color} type="button" className={frameColor === color ? 'palette-swatch active' : 'palette-swatch'} style={{ backgroundColor: color }} onClick={() => setFrameColor(color)} aria-label={`Выбрать цвет ${color}`} title={color} />)}
                  </div>
                  <label className="range-control">Интенсивность цвета <output>{frameIntensity}%</output><input type="range" min="10" max="100" value={frameIntensity} onChange={(event) => setFrameIntensity(Number(event.target.value))} /></label>
                </>}
              </div>

              <div className="tool-section">
                <h4>Текст на истории</h4>
                {!textOverlay ? <button className="tool-option" onClick={() => setTextOverlay({ value: 'Твоя надпись', font: textFonts[0].value, size: 34, color: '#000000', opacity: 100, x: 50, y: 50, align: 'center' })}>＋ Добавить текст</button> : <>
                  <textarea className="story-text-input" value={textOverlay.value} onFocus={() => { if (textOverlay.value === 'Твоя надпись') setTextOverlay({ ...textOverlay, value: '' }) }} onChange={(event) => setTextOverlay({ ...textOverlay, value: event.target.value })} placeholder="Напиши что-нибудь..." rows={3} />
                  <label className="range-control">Шрифт<select className="font-select" value={textOverlay.font} onChange={(event) => setTextOverlay({ ...textOverlay, font: event.target.value })}>{textFonts.map((font) => <option key={font.label} value={font.value}>{font.label}</option>)}</select></label>
                  <label className="range-control">Размер <output>{textOverlay.size}</output><input type="range" min="14" max="72" value={textOverlay.size} onChange={(event) => setTextOverlay({ ...textOverlay, size: Number(event.target.value) })} /></label>
                  <div className="text-style-row"><label className="color-input-label">Цвет текста <input type="color" value={textOverlay.color} onChange={(event) => setTextOverlay({ ...textOverlay, color: event.target.value })} /></label><label className="text-opacity-label">Прозрачность <input type="range" min="20" max="100" value={textOverlay.opacity} onChange={(event) => setTextOverlay({ ...textOverlay, opacity: Number(event.target.value) })} /></label></div>
                  <div className="tool-options text-align-options">
                    <button className={textOverlay.align === 'left' ? 'tool-option active' : 'tool-option'} onClick={() => setTextOverlay({ ...textOverlay, align: 'left' })}>Слева</button>
                    <button className={textOverlay.align === 'center' ? 'tool-option active' : 'tool-option'} onClick={() => setTextOverlay({ ...textOverlay, align: 'center' })}>По центру</button>
                    <button className={textOverlay.align === 'right' ? 'tool-option active' : 'tool-option'} onClick={() => setTextOverlay({ ...textOverlay, align: 'right' })}>Справа</button>
                    <button className="tool-option danger-option" onClick={() => setTextOverlay(null)}>Удалить текст</button>
                  </div>
                  <p className="position-hint">Надпись можно перетаскивать прямо по холсту.</p>
                </>}
              </div>

              {selectedPhoto && <div className="tool-section">
                <h4>Выбранная фотография</h4>
                <p className="selected-file-name">{selectedPhoto.name}</p>
                <p className="position-hint">Перетаскивай фото прямо на холсте, чтобы выбрать нужную часть.</p>
                <label className="range-control">Масштаб <output>{selectedPhoto.scale}%</output><input type="range" min="50" max="160" value={selectedPhoto.scale} onChange={(event) => updateSelected({ scale: Number(event.target.value) })} /></label>
                <div className="tool-options">
                  <button className="tool-option" onClick={() => updateSelected({ rotation: selectedPhoto.rotation - 90 })}>↶ Повернуть</button>
                  <button className="tool-option danger-option" onClick={removeSelected}>Удалить фото</button>
                </div>
              </div>}
              <button className="add-photo-button" onClick={() => fileInputRef.current?.click()} disabled={photos.length >= 6}>＋ Добавить фото</button>
            </aside>
          </div>
        </section>
      )}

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
