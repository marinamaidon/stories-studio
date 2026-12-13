import { useRef, useState } from 'react'
import Canvas from './editor/Canvas'
import { createEmptyStoryDocument, createId } from './editor/model'
import { getPhotoAssetUrl, registerPhotoAsset } from './editor/photoAssets'
import type { CanvasSettings, PhotoLayer, StoryDocument } from './editor/model'
import './App.css'

const tools = ['Макеты', 'Фото', 'Текст', 'Слои', 'Фон']

function getGridBoundaries(photos: PhotoLayer[], canvasWidth: number, canvasHeight: number) {
  const boundaries: { id: string; axis: 'x' | 'y'; firstId: string; secondId: string; left: number; top: number; width: number; height: number }[] = []
  for (let i = 0; i < photos.length; i += 1) {
    for (let j = i + 1; j < photos.length; j += 1) {
      const a = photos[i].transform
      const b = photos[j].transform
      const tolerance = 2
      const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
      const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
      if (overlapY > 24 && Math.abs(a.x + a.width - b.x) <= tolerance) {
        boundaries.push({ id: photos[i].id + ':' + photos[j].id, axis: 'x', firstId: photos[i].id, secondId: photos[j].id, left: (a.x + a.width) / canvasWidth * 100, top: Math.max(a.y, b.y) / canvasHeight * 100, width: 0, height: overlapY / canvasHeight * 100 })
      } else if (overlapY > 24 && Math.abs(b.x + b.width - a.x) <= tolerance) {
        boundaries.push({ id: photos[j].id + ':' + photos[i].id, axis: 'x', firstId: photos[j].id, secondId: photos[i].id, left: (b.x + b.width) / canvasWidth * 100, top: Math.max(a.y, b.y) / canvasHeight * 100, width: 0, height: overlapY / canvasHeight * 100 })
      }
      if (overlapX > 24 && Math.abs(a.y + a.height - b.y) <= tolerance) {
        boundaries.push({ id: photos[i].id + ':' + photos[j].id, axis: 'y', firstId: photos[i].id, secondId: photos[j].id, left: Math.max(a.x, b.x) / canvasWidth * 100, top: (a.y + a.height) / canvasHeight * 100, width: overlapX / canvasWidth * 100, height: 0 })
      } else if (overlapX > 24 && Math.abs(b.y + b.height - a.y) <= tolerance) {
        boundaries.push({ id: photos[j].id + ':' + photos[i].id, axis: 'y', firstId: photos[j].id, secondId: photos[i].id, left: Math.max(a.x, b.x) / canvasWidth * 100, top: (b.y + b.height) / canvasHeight * 100, width: overlapX / canvasWidth * 100, height: 0 })
      }
    }
  }
  return boundaries
}


const makeGrid = (count: number, columns: number) => Array.from({ length: count }, (_, i) => ({
  x: (i % columns) / columns,
  y: Math.floor(i / columns) / Math.ceil(count / columns),
  width: 1 / columns,
  height: 1 / Math.ceil(count / columns),
}))
function photoLayouts(count: number) {
  const feature = (small: number) => [
    { x: 0, y: 0, width: 0.64, height: 1 },
    ...Array.from({ length: small }, (_, i) => ({ x: 0.64, y: i / small, width: 0.36, height: 1 / small })),
  ]
  if (count === 1) return [{ id: 'full', name: 'На весь холст', cells: [{ x: 0, y: 0, width: 1, height: 1 }] }]
  if (count === 2) return [
    { id: 'columns', name: 'Две колонки', cells: makeGrid(2, 2) },
    { id: 'rows', name: 'Два ряда', cells: makeGrid(2, 1) },
    { id: 'feature', name: 'Большое + малое', cells: [{ x: 0, y: 0, width: 0.65, height: 1 }, { x: 0.65, y: 0.25, width: 0.35, height: 0.5 }] },
  ]
  if (count === 3) return [
    { id: 'feature', name: 'Большое + два', cells: feature(2) },
    { id: 'columns', name: 'Три колонки', cells: makeGrid(3, 3) },
    { id: 'rows', name: 'Три ряда', cells: makeGrid(3, 1) },
  ]
  if (count === 4) return [
    { id: 'grid', name: 'Сетка 2 × 2', cells: makeGrid(4, 2) },
    { id: 'feature', name: 'Большое + три', cells: feature(3) },
    { id: 'columns', name: 'Четыре колонки', cells: makeGrid(4, 4) },
  ]
  if (count === 5) return [
    { id: 'grid', name: 'Пять ячеек', cells: [{ x: 0, y: 0, width: 0.5, height: 0.5 }, { x: 0.5, y: 0, width: 0.5, height: 0.5 }, { x: 0, y: 0.5, width: 1/3, height: 0.5 }, { x: 1/3, y: 0.5, width: 1/3, height: 0.5 }, { x: 2/3, y: 0.5, width: 1/3, height: 0.5 }] },
    { id: 'feature', name: 'Большое + четыре', cells: feature(4) },
    { id: 'rows', name: 'Пять рядов', cells: makeGrid(5, 1) },
  ]
  return [
    { id: 'grid', name: 'Сетка 3 × 2', cells: makeGrid(6, 3) },
    { id: 'feature', name: 'Большое + пять', cells: feature(5) },
    { id: 'rows', name: 'Шесть рядов', cells: makeGrid(6, 1) },
  ]
}

const storyCanvas: CanvasSettings = {
  format: 'story',
  width: 1080,
  height: 1920,
  background: '#e7e1d9',
}

export default function App() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [story, setStory] = useState<StoryDocument>(() => createEmptyStoryDocument())
  const [activeTool, setActiveTool] = useState('Макеты')
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null)
  const [layoutMessage, setLayoutMessage] = useState('Выбери макет для фотографий.')
  const [selectedLayoutId, setSelectedLayoutId] = useState<string | null>(null)
  const gridDragState = useRef<{ axis: 'x' | 'y'; firstId: string; secondId: string; pointerStart: number; firstStart: PhotoLayer['transform']; secondStart: PhotoLayer['transform']; canvasSize: number } | null>(null)
  const [photoLimitNotice, setPhotoLimitNotice] = useState<{ accepted: number; rejected: number } | null>(null)
  const dragState = useRef<{ layerId: string; pointerX: number; pointerY: number; startPanX: number; startPanY: number; frameWidth: number; frameHeight: number } | null>(null)
  const activePointers = useRef(new Map<number, { x: number; y: number }>())
  const pinchState = useRef<{ layerId: string; pointerIds: [number, number]; startDistance: number; startZoom: number } | null>(null)
  const resizeState = useRef<{ layerId: string; corner: 'nw' | 'ne' | 'sw' | 'se'; pointerX: number; pointerY: number; start: PhotoLayer['transform']; canvasWidth: number; canvasHeight: number } | null>(null)

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    const currentCount = story.layers.filter((layer) => layer.type === 'photo').length
    const acceptedFiles = files.slice(0, Math.max(0, 6 - currentCount))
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
        const layers = [...current.layers, ...newLayers]
        const photos = layers.filter((layer): layer is PhotoLayer => layer.type === 'photo')
        const layout = photoLayouts(photos.length)[0]
        return {
          ...current,
          updatedAt: new Date().toISOString(),
          layers: layers.map((layer) => {
            const index = photos.findIndex((photo) => photo.id === layer.id)
            if (index < 0 || layer.type !== 'photo') return layer
            const cell = layout.cells[index]
            return { ...layer, fit: 'cover', transform: { ...layer.transform, x: cell.x * current.canvas.width, y: cell.y * current.canvas.height, width: cell.width * current.canvas.width, height: cell.height * current.canvas.height } }
          }),
        }
      })
      setSelectedLayoutId(photoLayouts(currentCount + acceptedFiles.length)[0].id)
      setLayoutMessage('Автоматически применён подходящий макет для ' + (currentCount + acceptedFiles.length) + ' фото.')
      setSelectedLayerId(newLayers[newLayers.length - 1].id)
      setEditorOpen(true)
      setActiveTool('Макеты')
    }
    event.target.value = ''
  }


  function applyPhotoLayout(layoutId: string) {
    const photos = story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo')
    const layout = photoLayouts(photos.length).find((item) => item.id === layoutId)
    if (!layout) return
    setStory((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      layers: current.layers.map((layer) => {
        const index = photos.findIndex((photo) => photo.id === layer.id)
        if (index < 0 || layer.type !== 'photo') return layer
        const cell = layout.cells[index]
        return {
          ...layer,
          fit: 'cover',
          cropX: 50,
          cropY: 50,
          transform: {
            ...layer.transform,
            x: cell.x * current.canvas.width,
            y: cell.y * current.canvas.height,
            width: cell.width * current.canvas.width,
            height: cell.height * current.canvas.height,
          },
        }
      }),
    }))
    setSelectedLayoutId(layout.id)
    setLayoutMessage('Применён макет «' + layout.name + '». Фотографии остаются отдельными слоями.')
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

  if (editorOpen) {
    return (
      <main className="editor">
      {photoLimitNotice && (
        <div className="notice-backdrop">
          <section className="notice-modal" role="dialog" aria-modal="true" aria-labelledby="photo-limit-title">
            <h2 id="photo-limit-title">Лимит фотографий</h2>
            <p>Принято фотографий: <strong>{photoLimitNotice.accepted}</strong>.</p>
            <p>Не загружено: <strong>{photoLimitNotice.rejected}</strong>. Максимум в проекте — 6 фотографий.</p>
            <button className="panel-action" onClick={() => setPhotoLimitNotice(null)}>Понятно</button>
          </section>
        </div>
      )}

        <header className="editor-topbar">
          <button className="back-button" onClick={() => setEditorOpen(false)} aria-label="Вернуться на главную"><span aria-hidden="true">←</span></button>
          <a className="brand" href="./"><img src="./favicon.svg" alt="" /><span>Stories Studio</span></a>
          <button className="save-button" disabled>Сохранить</button>
        </header>

        <div className="editor-workspace">
          <div className="canvas-area">
            <Canvas settings={story.canvas}>
              {story.layers.some((layer) => layer.type === 'photo') ? (
                story.layers.filter((layer) => layer.type === 'photo').map((layer) => {
                  const url = getPhotoAssetUrl(layer.assetId)
                  return url && layer.visible ? <div
                    key={layer.id}
                    className={selectedLayerId === layer.id ? "canvas-photo-frame selected" : "canvas-photo-frame"}
                    style={{ position: 'absolute', left: `${layer.transform.x / story.canvas.width * 100}%`, top: `${layer.transform.y / story.canvas.height * 100}%`, width: `${layer.transform.width / story.canvas.width * 100}%`, height: `${layer.transform.height / story.canvas.height * 100}%`, opacity: layer.transform.opacity, transform: `rotate(${layer.transform.rotation}deg)` }}
                    onPointerDown={(event) => {
                      if (layer.locked) return
                      event.preventDefault()
                      event.stopPropagation()
                      const bounds = event.currentTarget.getBoundingClientRect()
                      activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
                      event.currentTarget.setPointerCapture(event.pointerId)
                      if (activePointers.current.size >= 2) {
                        const entries = Array.from(activePointers.current.entries()).slice(-2)
                        const [first, second] = entries.map((entry) => entry[1])
                        pinchState.current = { layerId: layer.id, pointerIds: [entries[0][0], entries[1][0]], startDistance: Math.hypot(second.x - first.x, second.y - first.y), startZoom: layer.zoom ?? 1 }
                        dragState.current = null
                      } else {
                        dragState.current = { layerId: layer.id, pointerX: event.clientX, pointerY: event.clientY, startPanX: layer.panX ?? 0, startPanY: layer.panY ?? 0, frameWidth: bounds.width, frameHeight: bounds.height }
                      }
                      setSelectedLayerId(layer.id)
                    }}
                    onPointerMove={(event) => {
                      if (activePointers.current.has(event.pointerId)) activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
                      const pinch = pinchState.current
                      if (pinch?.layerId === layer.id) {
                        const first = activePointers.current.get(pinch.pointerIds[0])
                        const second = activePointers.current.get(pinch.pointerIds[1])
                        if (!first || !second) return
                        const distance = Math.hypot(second.x - first.x, second.y - first.y)
                        const zoom = Math.max(1, Math.min(4, pinch.startZoom * distance / Math.max(1, pinch.startDistance)))
                        setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id && item.type === 'photo' ? { ...item, zoom, panX: Math.max(-item.transform.width * (zoom - 1) / 2, Math.min(item.transform.width * (zoom - 1) / 2, item.panX ?? 0)), panY: Math.max(-item.transform.height * (zoom - 1) / 2, Math.min(item.transform.height * (zoom - 1) / 2, item.panY ?? 0)) } : item) }))
                        return
                      }
                      const drag = dragState.current
                      if (!drag || drag.layerId !== layer.id) return
                      const zoom = layer.zoom ?? 1
                      const deltaX = (event.clientX - drag.pointerX) / drag.frameWidth * layer.transform.width
                      const deltaY = (event.clientY - drag.pointerY) / drag.frameHeight * layer.transform.height
                      const maxPanX = layer.transform.width * (zoom - 1) / 2
                      const maxPanY = layer.transform.height * (zoom - 1) / 2
                      const panX = Math.max(-maxPanX, Math.min(maxPanX, drag.startPanX + deltaX))
                      const panY = Math.max(-maxPanY, Math.min(maxPanY, drag.startPanY + deltaY))
                      setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id && item.type === 'photo' ? { ...item, panX, panY } : item) }))
                    }}
                    onPointerUp={(event) => {
                      activePointers.current.delete(event.pointerId)
                      if (pinchState.current?.pointerIds.includes(event.pointerId)) pinchState.current = null
                      dragState.current = null
                    }}
                    onPointerCancel={(event) => {
                      activePointers.current.delete(event.pointerId)
                      pinchState.current = null
                      dragState.current = null
                    }}
                    onWheel={(event) => {
                      if (layer.locked) return
                      event.preventDefault()
                      const zoom = Math.max(1, Math.min(4, (layer.zoom ?? 1) * Math.exp(-event.deltaY * 0.0015)))
                      setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id && item.type === 'photo' ? { ...item, zoom, panX: Math.max(-item.transform.width * (zoom - 1) / 2, Math.min(item.transform.width * (zoom - 1) / 2, item.panX ?? 0)), panY: Math.max(-item.transform.height * (zoom - 1) / 2, Math.min(item.transform.height * (zoom - 1) / 2, item.panY ?? 0)) } : item) }))
                    }}
                  >
                    <img
                      className="canvas-photo"
                      src={url}
                      alt={layer.name}
                      draggable={false}
                      style={{ width: '100%', height: '100%', objectFit: layer.fit, objectPosition: '50% 50%', transform: `translate(${(layer.panX ?? 0) / layer.transform.width * 100}%, ${(layer.panY ?? 0) / layer.transform.height * 100}%) scale(${layer.zoom ?? 1})`, transformOrigin: 'center' }}
                    />
                    {selectedLayerId === layer.id && !layer.locked && (['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                      <button
                        key={corner}
                        type="button"
                        className={`transform-handle transform-handle-${corner}`}
                        aria-label="Изменить размер фотографии"
                        onPointerDown={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          const bounds = event.currentTarget.parentElement?.parentElement?.getBoundingClientRect()
                          if (!bounds) return
                          resizeState.current = { layerId: layer.id, corner, pointerX: event.clientX, pointerY: event.clientY, start: { ...layer.transform }, canvasWidth: bounds.width, canvasHeight: bounds.height }
                          event.currentTarget.setPointerCapture(event.pointerId)
                        }}
                        onPointerMove={(event) => {
                          const resize = resizeState.current
                          if (!resize || resize.layerId !== layer.id || resize.corner !== corner) return
                          const dx = (event.clientX - resize.pointerX) / resize.canvasWidth * story.canvas.width
                          const dy = (event.clientY - resize.pointerY) / resize.canvasHeight * story.canvas.height
                          const minWidth = story.canvas.width * 0.06
                          const minHeight = story.canvas.height * 0.06
                          let { x, y, width, height } = resize.start
                          if (corner.includes('e')) width = Math.max(minWidth, resize.start.width + dx)
                          if (corner.includes('s')) height = Math.max(minHeight, resize.start.height + dy)
                          if (corner.includes('w')) {
                            const nextWidth = Math.max(minWidth, resize.start.width - dx)
                            x = resize.start.x + resize.start.width - nextWidth
                            width = nextWidth
                          }
                          if (corner.includes('n')) {
                            const nextHeight = Math.max(minHeight, resize.start.height - dy)
                            y = resize.start.y + resize.start.height - nextHeight
                            height = nextHeight
                          }
                          setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id && item.type === 'photo' ? { ...item, transform: { ...resize.start, x, y, width, height } } : item) }))
                        }}
                        onPointerUp={() => { resizeState.current = null }}
                        onPointerCancel={() => { resizeState.current = null }}
                      />
                    ))}
                  </div> : null
                })
              ) : (
                <button className="canvas-empty" onClick={() => fileInput.current?.click()}>
                  <span className="canvas-plus">+</span>
                  <strong>Добавить фотографию</strong>
                  <span>Выбери изображение для своей истории</span>
                </button>
              )}
              {getGridBoundaries(story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo'), story.canvas.width, story.canvas.height).map((edge) => (
                <button
                  key={edge.id}
                  type="button"
                  className={edge.axis === 'x' ? 'grid-boundary grid-boundary-vertical' : 'grid-boundary grid-boundary-horizontal'}
                  aria-label="Изменить размер ячеек сетки"
                  style={{ left: edge.left + '%', top: edge.top + '%', width: edge.width ? edge.width + '%' : undefined, height: edge.height ? edge.height + '%' : undefined }}
                  onPointerDown={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    const first = story.layers.find((layer): layer is PhotoLayer => layer.id === edge.firstId && layer.type === 'photo')
                    const second = story.layers.find((layer): layer is PhotoLayer => layer.id === edge.secondId && layer.type === 'photo')
                    if (!first || !second) return
                    const bounds = event.currentTarget.parentElement?.getBoundingClientRect()
                    if (!bounds) return
                    gridDragState.current = { axis: edge.axis, firstId: first.id, secondId: second.id, pointerStart: edge.axis === 'x' ? event.clientX : event.clientY, firstStart: { ...first.transform }, secondStart: { ...second.transform }, canvasSize: edge.axis === 'x' ? bounds.width : bounds.height }
                    event.currentTarget.setPointerCapture(event.pointerId)
                  }}
                  onPointerMove={(event) => {
                    const drag = gridDragState.current
                    if (!drag) return
                    const delta = (drag.axis === 'x' ? event.clientX : event.clientY) - drag.pointerStart
                    const scale = drag.axis === 'x' ? story.canvas.width : story.canvas.height
                    const change = delta / drag.canvasSize * scale
                    const firstSize = drag.axis === 'x' ? drag.firstStart.width : drag.firstStart.height
                    const secondSize = drag.axis === 'x' ? drag.secondStart.width : drag.secondStart.height
                    const bounded = Math.max(-firstSize + scale * 0.12, Math.min(secondSize - scale * 0.12, change))
                    setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((layer) => {
                      if (layer.id === drag.firstId && layer.type === 'photo') return { ...layer, transform: drag.axis === 'x' ? { ...drag.firstStart, width: drag.firstStart.width + bounded } : { ...drag.firstStart, height: drag.firstStart.height + bounded } }
                      if (layer.id === drag.secondId && layer.type === 'photo') return { ...layer, transform: drag.axis === 'x' ? { ...drag.secondStart, x: drag.secondStart.x + bounded, width: drag.secondStart.width - bounded } : { ...drag.secondStart, y: drag.secondStart.y + bounded, height: drag.secondStart.height - bounded } }
                      return layer
                    }) }))
                  }}
                  onPointerUp={() => { gridDragState.current = null }}
                  onPointerCancel={() => { gridDragState.current = null }}
                />
              ))}
            </Canvas>
            <span className="canvas-caption">ИСТОРИЯ · 9:16</span>
          </div>

          <input ref={fileInput} className="visually-hidden" type="file" accept="image/*" multiple onChange={handlePhotoChange} />

          <section className="tool-dock">
            <nav className="tool-tabs" aria-label="Инструменты редактора">
              {tools.map((tool, index) => (
                <button key={tool} className={activeTool === tool ? 'tool-tab active' : 'tool-tab'} onClick={() => setActiveTool(tool)}>
                  <span className="tool-symbol">{['▦', '▧', 'T', '▤', '◐'][index]}</span>
                  {tool}
                </button>
              ))}
            </nav>
            <div className="tool-panel">
              {activeTool === 'Фото' && (
                <div className="photos-panel">
                  <div className="photos-panel-heading"><div><strong>Фотографии · {story.layers.filter((layer) => layer.type === 'photo').length} / 6</strong><span>Выбери снимок, чтобы выделить его на холсте.</span></div><button className="panel-action" disabled={story.layers.filter((layer) => layer.type === 'photo').length >= 6} onClick={() => fileInput.current?.click()}>Добавить фото</button></div>
                  <div className="photo-library">
                    {story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo').map((photo) => {
                      const url = getPhotoAssetUrl(photo.assetId)
                      return <button key={photo.id} type="button" className={selectedLayerId === photo.id ? 'photo-library-item selected' : 'photo-library-item'} onClick={() => setSelectedLayerId(photo.id)} title={photo.name}>{url ? <img src={url} alt="" /> : <span>Фото</span>}<span>{photo.name}</span></button>
                    })}
                    {story.layers.filter((layer) => layer.type === 'photo').length === 0 && <span className="photo-library-empty">Здесь будут фотографии проекта.</span>}
                  </div>
                </div>
              )}
              {activeTool === 'Макеты' && (
                <div className="layouts-panel">

                  <strong>Макеты · {story.layers.filter((layer) => layer.type === 'photo').length} / 6 фото</strong>
                  <span>{layoutMessage}</span>
                  <div className="layout-options">
                    {photoLayouts(story.layers.filter((layer) => layer.type === 'photo').length).map((layout) => (
                      <button type="button" aria-pressed={selectedLayoutId === layout.id} className={selectedLayoutId === layout.id ? "layout-option selected" : "layout-option"} key={layout.id} onClick={() => applyPhotoLayout(layout.id)}>
                        <span className="layout-preview layout-dynamic">
                          {layout.cells.map((cell, index) => <i key={index} style={{ width: (cell.width * 100) + '%', height: (cell.height * 100) + '%', left: (cell.x * 100) + '%', top: (cell.y * 100) + '%' }} />)}
                        </span>
                        <span>{layout.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {activeTool === 'Текст' && <div><strong>Текст</strong><span>Добавление текстовых объектов появится на следующем этапе.</span></div>}
              {activeTool === 'Слои' && (
                <div>
                  <strong>Слои · {story.layers.length}</strong>
                  {story.layers.length === 0
                    ? <span>Пока нет объектов на холсте.</span>
                    : story.layers.map((layer, index) => (
                      <div key={layer.id} className={selectedLayerId === layer.id ? 'layer-row selected' : 'layer-row'}>
                        <button className="layer-name" onClick={() => setSelectedLayerId(layer.id)} type="button">
                          {layer.name}{layer.locked ? ' · 🔒' : ''}
                        </button>
                        <button className="layer-control" type="button" aria-label={layer.visible ? 'Скрыть слой' : 'Показать слой'} onClick={() => setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id ? { ...item, visible: !item.visible } : item) }))}>{layer.visible ? '◉' : '○'}</button>
                        <button className="layer-control" type="button" aria-label="Переместить слой выше" title="Выше" disabled={index === story.layers.length - 1} onClick={() => moveLayer(layer.id, 'up')}>↑</button>
                        <button className="layer-control" type="button" aria-label="Переместить слой ниже" title="Ниже" disabled={index === 0} onClick={() => moveLayer(layer.id, 'down')}>↓</button>
                        <button className="layer-control" type="button" aria-label={layer.locked ? 'Разблокировать слой' : 'Заблокировать слой'} onClick={() => setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.map((item) => item.id === layer.id ? { ...item, locked: !item.locked } : item) }))}>{layer.locked ? '🔒' : '⌑'}</button>
                        <button className="layer-control delete" type="button" aria-label="Удалить слой" onClick={() => { setStory((current) => ({ ...current, updatedAt: new Date().toISOString(), layers: current.layers.filter((item) => item.id !== layer.id) })); if (selectedLayerId === layer.id) setSelectedLayerId(null) }}>×</button>
                      </div>
                    ))}
                </div>
              )}
              {activeTool === 'Фон' && <div><strong>Фон</strong><span>Настройки фона добавим вместе с системой объектов.</span></div>}
            </div>
          </section>
        </div>
        <footer className="footer editor-footer"><span>© 2026 Stories Studio</span><span className="footer-credit">by marinamaidon</span></footer>
      </main>
    )
  }

  return (
    <main className="home">
      <header className="topbar">
        <a className="brand" href="./" aria-label="Stories Studio">
          <img src="./favicon.svg" alt="" />
          <span>Stories Studio</span>
        </a>
        <span className="edition">YOUR CREATIVE SPACE</span>
      </header>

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
        <div className="empty-projects">
          <span className="empty-mark">✳</span><p>Здесь появятся твои истории</p><span>Создай первую композицию, чтобы начать.</span>
        </div>
      </section>

      <input ref={fileInput} className="visually-hidden" type="file" accept="image/*" multiple onChange={handlePhotoChange} />
      <footer className="footer"><span>© 2026 Stories Studio</span><span className="footer-credit">by marinamaidon</span></footer>
    </main>
  )
}
