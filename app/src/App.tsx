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

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState('')
  const [selectedStyle, setSelectedStyle] = useState<StyleId | null>(null)

  useEffect(() => {
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl)
    }
  }, [photoUrl])

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      window.alert('Пожалуйста, выбери файл изображения.')
      event.target.value = ''
      return
    }

    const nextUrl = URL.createObjectURL(file)
    setPhotoUrl(nextUrl)
    setPhotoName(file.name)
    setSelectedStyle(null)
    event.target.value = ''
  }

  function openFilePicker() {
    fileInputRef.current?.click()
  }

  return (
    <main className="app">
      <header className="header">
        <h1>Stories Studio</h1>
        <span>YOUR CREATIVE SPACE</span>
      </header>

      <section className="welcome">
        <p className="eyebrow">CREATE SOMETHING BEAUTIFUL</p>
        <h2>Твои истории.<br />Твой стиль.</h2>
        <p className="description">
          Создавай уникальные истории с помощью шаблонов,
          фотографий и творческих инструментов.
        </p>
        <button className="primary-button" onClick={openFilePicker}>
          {photoUrl ? 'Выбрать другое фото' : 'Загрузить фотографию'}
        </button>
        <input
          ref={fileInputRef}
          className="file-input"
          type="file"
          accept="image/*"
          onChange={handlePhotoChange}
          aria-label="Выбрать фотографию"
        />
      </section>

      {photoUrl && (
        <section className="photo-workspace" aria-live="polite">
          <div className="workspace-heading">
            <div>
              <p className="eyebrow">YOUR PHOTO</p>
              <h3>Фотография загружена</h3>
              <p className="photo-name">{photoName}</p>
            </div>
            <button className="text-button" onClick={openFilePicker}>
              Заменить
            </button>
          </div>
          <div className="photo-preview">
            <img
              className={selectedStyle ? `photo-image filter-${selectedStyle}` : 'photo-image'}
              src={photoUrl}
              alt="Предварительный просмотр выбранной фотографии"
            />
          </div>
          {selectedStyle && (
            <p className="active-style">Применён стиль: {styles.find((style) => style.id === selectedStyle)?.name}</p>
          )}
        </section>
      )}

      <section className="styles">
        <h3>Выбери настроение</h3>
        <p className="styles-description">Нажми на стиль, чтобы применить его к фотографии.</p>
        <div className="style-list">
          {styles.map((style) => (
            <button
              key={style.id}
              type="button"
              className={`style-card ${style.id}${selectedStyle === style.id ? ' selected' : ''}`}
              onClick={() => setSelectedStyle(style.id)}
              aria-pressed={selectedStyle === style.id}
            >
              {style.name}
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}

export default App
