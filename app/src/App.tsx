import { useRef, useState } from 'react'
import Canvas from './editor/Canvas'
import { createEmptyStoryDocument, createId } from './editor/model'
import { getPhotoAssetUrl, registerPhotoAsset } from './editor/photoAssets'
import type { CanvasSettings, PhotoLayer, StoryDocument } from './editor/model'
import './App.css'

const categories = ['Editorial', 'Film', 'Minimal', 'Scrapbook', 'Art', 'Colorful']
const tools = ['Фото', 'Текст', 'Слои', 'Фон']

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
  const [activeTool, setActiveTool] = useState('Фото')
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null)

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) {
      const { id: assetId } = registerPhotoAsset(file)
      const photoLayer: PhotoLayer = {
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

      setStory((current) => ({
        ...current,
        updatedAt: new Date().toISOString(),
        layers: [...current.layers, photoLayer],
      }))
      setSelectedLayerId(photoLayer.id)
      setEditorOpen(true)
      setActiveTool('Фото')
      event.target.value = ''
    }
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
                  return url ? <img key={layer.id} className={selectedLayerId === layer.id ? "canvas-photo selected" : "canvas-photo"} src={url} alt={layer.name} onClick={() => setSelectedLayerId(layer.id)} /> : null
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

          <input ref={fileInput} className="visually-hidden" type="file" accept="image/*" onChange={handlePhotoChange} />

          <section className="tool-dock">
            <nav className="tool-tabs" aria-label="Инструменты редактора">
              {tools.map((tool, index) => (
                <button key={tool} className={activeTool === tool ? 'tool-tab active' : 'tool-tab'} onClick={() => setActiveTool(tool)}>
                  <span className="tool-symbol">{['▧', 'T', '▤', '◐'][index]}</span>
                  {tool}
                </button>
              ))}
            </nav>
            <div className="tool-panel">
              {activeTool === 'Фото' && (
                <>
                  <div><strong>Фотография</strong><span>Добавь изображение на холст</span></div>
                  <button className="panel-action" onClick={() => fileInput.current?.click()}>Выбрать фото</button>
                </>
              )}
              {activeTool === 'Текст' && <div><strong>Текст</strong><span>Добавление текстовых объектов появится на следующем этапе.</span></div>}
              {activeTool === 'Слои' && (
                <div>
                  <strong>Слои · {story.layers.length}</strong>
                  {story.layers.length === 0
                    ? <span>Пока нет объектов на холсте.</span>
                    : story.layers.map((layer) => (
                      <button
                        key={layer.id}
                        className={selectedLayerId === layer.id ? 'layer-item selected' : 'layer-item'}
                        onClick={() => setSelectedLayerId(layer.id)}
                        type="button"
                      >
                        {layer.name}
                      </button>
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
