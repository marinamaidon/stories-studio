import { useEffect, useRef, useState } from 'react'
import './App.css'

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState('')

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
            <img src={photoUrl} alt="Предварительный просмотр выбранной фотографии" />
          </div>
        </section>
      )}

      <section className="styles">
        <h3>Выбери настроение</h3>
        <div className="style-list">
          <div className="style-card editorial">Editorial</div>
          <div className="style-card film">Film</div>
          <div className="style-card minimal">Minimal</div>
          <div className="style-card scrapbook">Scrapbook</div>
          <div className="style-card art">Art</div>
          <div className="style-card colorful">Colorful</div>
        </div>
      </section>
    </main>
  )
}

export default App
