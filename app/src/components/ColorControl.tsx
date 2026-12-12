import { useEffect, useState } from 'react'
import { colorSwatches } from '../editorConfig'

type ColorControlProps = { label: string; value: string; onChange: (value: string) => void; onPreview?: (value: string | null) => void; className?: string }



export function ColorControl({ label, value, onChange, onPreview, className = '' }: ColorControlProps) {
  const [draft, setDraft] = useState(value)
  const [open, setOpen] = useState(false)
  useEffect(() => setDraft(value), [value])
  const isValid = /^#[0-9a-fA-F]{6}$/.test(draft)
  const closeWithoutSaving = () => { setDraft(value); onPreview?.(null); setOpen(false) }
  const updateDraft = (next: string) => { setDraft(next); onPreview?.(next) }
  return (
    <div className={'color-control ' + className}>
      <span className="color-control-label">{label}</span>
      <button type="button" className="color-picker-trigger" style={{ backgroundColor: value }} aria-label={'Открыть палитру: ' + label} aria-expanded={open} onClick={() => { if (open) closeWithoutSaving(); else { setDraft(value); onPreview?.(value); setOpen(true) } }} />
      <span className="color-value-label">{value.toUpperCase()}</span>
      {open && <div className="color-picker-popover">
        <div className="color-picker-heading"><span>{label}</span><button type="button" className="color-picker-close" aria-label="Закрыть палитру" onClick={closeWithoutSaving}>×</button></div>
        <div className="color-picker-swatches">{colorSwatches.map((color) => <button key={color} type="button" className={'color-picker-swatch ' + (draft.toLowerCase() === color ? 'active' : '')} style={{ backgroundColor: color }} aria-label={'Цвет ' + color} onMouseEnter={() => onPreview?.(color)} onMouseLeave={() => onPreview?.(draft)} onClick={() => updateDraft(color)} />)}</div>
        <div className="color-picker-custom"><input type="color" aria-label={'Выбрать цвет: ' + label} value={isValid ? draft : value} onChange={(event) => updateDraft(event.target.value)} /><input className="color-hex-input" aria-label={'HEX-код: ' + label} value={draft} maxLength={7} spellCheck={false} onChange={(event) => updateDraft(event.target.value)} /></div>
        <button type="button" className="color-confirm-button" onClick={() => { if (isValid) onChange(draft); onPreview?.(null); setOpen(false) }} disabled={!isValid}>ОК</button>
      </div>}
    </div>
  )
}
