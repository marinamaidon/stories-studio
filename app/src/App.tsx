import { useRef, useState } from 'react'
import Canvas from './editor/Canvas'
import { createEmptyStoryDocument, createId } from './editor/model'
import { getPhotoAssetUrl, registerPhotoAsset } from './editor/photoAssets'
import type { CanvasSettings, PhotoLayer, StoryDocument } from './editor/model'
import './App.css'

const categories = ['Editorial', 'Film', 'Minimal', 'Scrapbook', 'Art', 'Colorful']
const tools = ['Макеты', 'Фото', 'Текст', 'Слои', 'Фон']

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
  const [photoMessage, setPhotoMessage] = useState('')

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    const currentCount = story.layers.filter((layer) => layer.type === 'photo').length
    const acceptedFiles = files.slice(0, Math.max(0, 6 - currentCount))
    const rejectedCount = files.length - acceptedFiles.length
    if (rejectedCount > 0) setPhotoMessage(`Не загружено фотографий: ${rejectedCount}. Максимум в проекте — 6.`)
    else if (acceptedFiles.length > 0) setPhotoMessage(`Фотографий в проекте: ${currentCount + acceptedFiles.length} из 6.`)
    if (acceptedFiles.length > 0) {
      const newLayers: PhotoLayer[] = acceptedFiles.map((file) => {
        const { id: assetId } = registerPhotoAsset(file)
        return {
          id: createId(),
          type: 'photo',
          name: file.name,
          assetId,
          fit: 'cover',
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
        if (photos.length === 2 || photos.length === 3) {
          const positions = photos.length === 2
            ? [
                { x: 0, y: 0, width: storyCanvas.width / 2, height: storyCanvas.height },
                { x: storyCanvas.width / 2, y: 0, width: storyCanvas.width / 2, height: storyCanvas.height },
              ]
            : [
                { x: 0, y: 0, width: storyCanvas.width, height: storyCanvas.height / 2 },
                { x: 0, y: storyCanvas.height / 2, width: storyCanvas.width / 2, height: storyCanvas.height / 2 },
                { x: storyCanvas.width / 2, y: storyCanvas.height / 2, width: storyCanvas.width / 2, height: storyCanvas.height / 2 },
              ]
          return {
            ...current,
            updatedAt: new Date().toISOString(),
            layers: layers.map((layer) => {
              const index = photos.findIndex((photo) => photo.id === layer.id)
              return index < 0 || layer.type !== 'photo'
                ? layer
                : { ...layer, transform: { ...layer.transform, ...positions[index] } }
            }),
          }
        }
        return { ...current, updatedAt: new Date().toISOString(), layers }
      })
      setLayoutMessage(newLayers.length + story.layers.filter((layer) => layer.type === 'photo').length === 3
        ? 'Для трёх фотографий автоматически применён макет «Большое + два».'
        : 'Для двух фотографий автоматически применён макет «Рядом».')
      setSelectedLayerId(newLayers[newLayers.length - 1].id)
      setEditorOpen(true)
      setActiveTool('Макеты')
      event.target.value = ''
    }
  }

  function applyPhotoLayout(layout: 'vertical' | 'horizontal' | 'feature' | 'three-columns' | 'three-feature' | 'three-rows') {
    const photos = story.layers.filter((layer): layer is PhotoLayer => layer.type === 'photo')
    if (photos.length !== 2 && photos.length !== 3) {
      setLayoutMessage('Сейчас доступны макеты для двух или трёх фотографий.')
      return
    }

    const positions = photos.length === 2
      ? layout === 'vertical'
        ? [{ x: 0, y: 0, width: 540, height: 1920 }, { x: 540, y: 0, width: 540, height: 1920 }]
        : layout === 'horizontal'
          ? [{ x: 0, y: 0, width: 1080, height: 960 }, { x: 0, y: 960, width: 1080, height: 960 }]
          : [{ x: 0, y: 0, width: 700, height: 1920 }, { x: 700, y: 640, width: 380, height: 640 }]
      : layout === 'three-columns'
        ? [0, 1, 2].map((index) => ({ x: index * 360, y: 0, width: 360, height: 1920 }))
        : layout === 'three-rows'
          ? [0, 1, 2].map((index) => ({ x: 0, y: index * 640, width: 1080, height: 640 }))
          : [{ x: 0, y: 0, width: 700, height: 1920 }, { x: 700, y: 0, width: 380, height: 960 }, { x: 700, y: 960, width: 380, height: 960 }]

    setStory((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      layers: current.layers.map((layer) => {
        const photoIndex = photos.findIndex((photo) => photo.id === layer.id)
        if (photoIndex < 0 || layer.type !== 'photo') return layer
        return { ...layer, fit: 'cover', transform: { ...layer.transform, ...positions[photoIndex] } }
      }),
    }))
    setLayoutMessage('Макет применён. Каждую фотографию можно выбирать и перемещать отдельно через слои.')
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

  function openEditor() {
    setEditorOpen(true)
    setActiveTool('Фото')
  }

  if (editorOpen) {
    return (
      <main className="editor">
        <header className="editor-topbar">
          <button className="back-button" onClick={() => setEditorOpen(false)} aria-label="Вернуться на главную">←</button>
          <a className="brand" href="./"><img src="./favicon.svg" alt="" /><span>Stories Studio</span></a>
          <button className="save-button" disabled>Сохранить</button>
        </header>

        <div className="editor-workspace">
          <div className="canvas-area">
            <Canvas settings={story.canvas}>
              {story.layers.some((layer) => layer.type === 'photo') ? (
                story.layers.filter((layer) => layer.type === 'photo').map((layer) => {
                  const url = getPhotoAssetUrl(layer.assetId)
                  return url && layer.visible ? <img key={layer.id} className={selectedLayerId === layer.id ? "canvas-photo selected" : "canvas-photo"} style={{ position: 'absolute', left: `${layer.transform.x / story.canvas.width * 100}%`, top: `${layer.transform.y / story.canvas.height * 100}%`, width: `${layer.transform.width / story.canvas.width * 100}%`, height: `${layer.transform.height / story.canvas.height * 100}%`, objectFit: layer.fit, opacity: layer.transform.opacity, transform: `rotate(${layer.transform.rotation}deg)` }} src={url} alt={layer.name} onClick={() => !layer.locked && setSelectedLayerId(layer.id)} /> : null
                })
              ) : (
                <button className="canvas-empty" onClick={() => fileInput.current?.click()}>
                  <span className="canvas-plus">+</span>
                  <strong>Добавить фотографию</strong>
                  <span>Выбери изображение для своей истории</span>
                </button>
              )}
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
                <>
                  <div><strong>Фотографии</strong><span>До 6 фотографий. {photoMessage}</span></div>
                  <button className="panel-action" disabled={story.layers.filter((layer) => layer.type === 'photo').length >= 6} onClick={() => fileInput.current?.click()}>Добавить фото</button>
                </>
              )}
              {activeTool === 'Макеты' && (
                <div className="layouts-panel">
                  <strong>Макеты для {story.layers.filter((layer) => layer.type === 'photo').length} фото</strong>
                  <span>{layoutMessage}</span>
                  <div className="layout-options">
                    {story.layers.filter((layer) => layer.type === 'photo').length === 3 ? (
                      <>
                        <button className="layout-option" onClick={() => applyPhotoLayout('three-feature')}><span className="layout-preview layout-feature"><i /><i /><i /></span><span>Большое + два</span></button>
                        <button className="layout-option" onClick={() => applyPhotoLayout('three-columns')}><span className="layout-preview layout-vertical"><i /><i /><i /></span><span>Три колонки</span></button>
                        <button className="layout-option" onClick={() => applyPhotoLayout('three-rows')}><span className="layout-preview layout-horizontal"><i /><i /><i /></span><span>Три ряда</span></button>
                      </>
                    ) : (
                      <>
                        <button className="layout-option" onClick={() => applyPhotoLayout('vertical')}><span className="layout-preview layout-vertical"><i /><i /></span><span>Рядом</span></button>
                        <button className="layout-option" onClick={() => applyPhotoLayout('horizontal')}><span className="layout-preview layout-horizontal"><i /><i /></span><span>Друг над другом</span></button>
                        <button className="layout-option" onClick={() => applyPhotoLayout('feature')}><span className="layout-preview layout-feature"><i /><i /></span><span>Большое + малое</span></button>
                      </>
                    )}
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
        <p className="intro">Создавай визуальные истории в своём стиле.</p>
        <button className="create-button" onClick={openEditor}>
          <span className="plus">+</span>
          Создать историю
        </button>
      </section>

      <section className="section styles-section">
        <div className="section-heading">
          <div><p className="eyebrow">FIND YOUR MOOD</p><h2>Стили и идеи</h2></div>
          <span className="section-note">01 — 06</span>
        </div>
        <div className="style-grid">
          {categories.map((category, index) => (
            <article className={`style-card style-card-${index + 1}`} key={category}>
              <span className="style-number">0{index + 1}</span><h3>{category}</h3><span className="style-arrow">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className="section projects-section">
        <div className="section-heading">
          <div><p className="eyebrow">YOUR WORKSPACE</p><h2>Мои проекты</h2></div>
          <span className="section-note">ЛОКАЛЬНО</span>
        </div>
        <div className="empty-projects">
          <span className="empty-mark">✳</span><p>Здесь появятся твои истории</p><span>Создай первую композицию, чтобы начать.</span>
        </div>
      </section>

      <footer className="footer"><span>© 2026 Stories Studio</span><span>by marinamaidon</span></footer>
    </main>
  )
}
