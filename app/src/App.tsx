
import './App.css'

function App() {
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
        <button>Начать создание</button>
      </section>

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
