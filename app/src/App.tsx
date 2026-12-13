import { useRef, useState } from 'react'
import './App.css'

const categories = ['Editorial', 'Film', 'Minimal', 'Scrapbook', 'Art', 'Colorful']

export default function App() {
  const fileInput = useRef<HTMLInputElement>(null)
  const [photoName, setPhotoName] = useState('')

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) setPhotoName(file.name)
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
        <button className="create-button" onClick={() => fileInput.current?.click()}>
          <span className="plus">+</span>
          Создать историю
        </button>
        <input ref={fileInput} className="visually-hidden" type="file" accept="image/*" onChange={handlePhotoChange} />
        {photoName && <p className="selected-file">Выбрано фото: {photoName}</p>}
      </section>

      <section className="section styles-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">FIND YOUR MOOD</p>
            <h2>Стили и идеи</h2>
          </div>
          <span className="section-note">01 — 06</span>
        </div>
        <div className="style-grid">
          {categories.map((category, index) => (
            <article className={`style-card style-card-${index + 1}`} key={category}>
              <span className="style-number">0{index + 1}</span>
              <h3>{category}</h3>
              <span className="style-arrow">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className="section projects-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">YOUR WORKSPACE</p>
            <h2>Мои проекты</h2>
          </div>
          <span className="section-note">ЛОКАЛЬНО</span>
        </div>
        <div className="empty-projects">
          <span className="empty-mark">✳</span>
          <p>Здесь появятся твои истории</p>
          <span>Создай первую композицию, чтобы начать.</span>
        </div>
      </section>

      <footer className="footer">
        <span>© 2026 Stories Studio</span>
        <span>by marinamaidon</span>
      </footer>
    </main>
  )
}
