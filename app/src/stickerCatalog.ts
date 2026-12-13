export type StickerCategory = {
  id: string
  name: string
  icon: string
  groups: Array<{ id: string; name: string; items: string[] }>
}

export const stickerCategories: StickerCategory[] = [
  { id: 'aesthetic', name: 'Эстетика', icon: '✦', groups: [
    { id: 'sparkles', name: 'Блеск и сияние', items: ['✨', '✦', '✧', '⋆', '✩', '✪', '❋', '⁺₊'] },
    { id: 'minimal', name: 'Минимализм', items: ['○', '◌', '◦', '·', '⌁', '〰', '⊹', '⟡'] },
    { id: 'vintage', name: 'Винтаж', items: ['❦', '❧', '༄', '༺', '༻', '❁', '✿', '❀'] },
  ]},
  { id: 'nature', name: 'Природа', icon: '🌿', groups: [
    { id: 'flowers', name: 'Цветы', items: ['🌸', '🌷', '🌹', '🌻', '🌼', '🪷', '💐', '🥀', '🌺', '🪻'] },
    { id: 'leaves', name: 'Листья и растения', items: ['🌿', '🍃', '☘️', '🍀', '🪴', '🌱', '🌾', '🍂', '🍁'] },
    { id: 'weather', name: 'Небо и погода', items: ['☀️', '🌙', '⭐', '🌈', '☁️', '🌧️', '❄️', '🌊'] },
  ]},
  { id: 'love', name: 'Любовь', icon: '♡', groups: [
    { id: 'hearts', name: 'Сердца', items: ['❤️', '🩷', '🧡', '💛', '💚', '🩵', '💙', '💜', '🤍', '🤎', '🖤', '♡', '♥', 'ღ'] },
    { id: 'romance', name: 'Романтика', items: ['💌', '💋', '💍', '💐', '🕊️', '🎀', '💕', '💞', '💗'] },
  ]},
  { id: 'food', name: 'Еда и напитки', icon: '☕', groups: [
    { id: 'coffee', name: 'Кофе и напитки', items: ['☕', '🧋', '🍵', '🥤', '🍷', '🍸', '🍹', '🧃'] },
    { id: 'food', name: 'Еда и десерты', items: ['🍓', '🍒', '🍋', '🍑', '🥐', '🍰', '🧁', '🍪', '🍫', '🍯'] },
  ]},
  { id: 'travel', name: 'Путешествия', icon: '✈️', groups: [
    { id: 'travel', name: 'В дороге', items: ['✈️', '🚗', '🚲', '🚂', '🧳', '🗺️', '🧭', '🎟️'] },
    { id: 'places', name: 'Места', items: ['🏖️', '🏝️', '🏙️', '🏛️', '🗼', '⛺', '🌉', '🏔️'] },
  ]},
  { id: 'objects', name: 'Предметы', icon: '📷', groups: [
    { id: 'photo', name: 'Фото и творчество', items: ['📷', '📸', '🎞️', '🖼️', '🎨', '🖌️', '✏️', '📝'] },
    { id: 'daily', name: 'Повседневное', items: ['🕯️', '📚', '🎧', '💻', '📱', '🪞', '🛍️', '🔑'] },
  ]},
  { id: 'celebration', name: 'Праздник', icon: '🎉', groups: [
    { id: 'party', name: 'Праздник', items: ['🎉', '🎊', '🎈', '🎁', '🎂', '🥂', '🪩', '🎀'] },
    { id: 'symbols', name: 'Символы', items: ['★', '☆', '✿', '❣', '‼', '?!', '＋', '♡'] },
  ]},
  { id: 'shapes', name: 'Фигуры и линии', icon: '◇', groups: [
    { id: 'shapes', name: 'Геометрия', items: ['○', '●', '◯', '□', '■', '▢', '△', '▲', '◇', '◆', '♡', '☆'] },
    { id: 'arrows', name: 'Стрелки', items: ['→', '↗', '↘', '←', '↖', '↙', '⟶', '➜', '➳', '➵'] },
    { id: 'lines', name: 'Линии и разделители', items: ['〰', '﹏', '〜', '─', '━', '┄', '┈', '⋯', '⁓'] },
  ]},
  { id: 'cute', name: 'Милое', icon: '🧸', groups: [
    { id: 'cute', name: 'Милые детали', items: ['🧸', '🐻', '🐰', '🐱', '🐣', '🍡', '🍬', '🧸', '🎀', '🫧'] },
    { id: 'faces', name: 'Эмоции', items: ['☺️', '😊', '🥹', '😍', '😎', '🤍', '🥰', '😌'] },
  ]},
]

export const stickerStyles = ['Все стили', 'Минимализм', 'Пастельный', 'Яркий', 'Винтаж', 'Рукописный']
