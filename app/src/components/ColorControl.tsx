import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { colorSwatches } from '../editorConfig'

type ColorControlProps = { label: string; value: string; onChange: (value: string) => void; onPreview?: (value: string | null) => void; className?: string }



export function ColorControl({ label, value, onChange, onPreview, className = '' }: ColorControlProps) {
  const [draft, setDraft] = useState(value)
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [popoverPosition, setPopoverPosition] = useState({ left: 12, top: 12 })
  useEffect(() => setDraft(value), [value])
  const isValid = /^#[0-9a-fA-F]{6}$/.test(draft)
  useEffect(() => {
    if (!open) return
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const width = Math.min(250, window.innerWidth - 24)
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))
      const top = Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - 230))
      setPopoverPosition({ left, top })
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open])
  const closeWithoutSaving = () => { setDraft(value); onPreview?.(null); setOpen(false) }
  const updateDraft = (next: string) => { setDraft(next); onPreview?.(next) }
  return (
    <div className={'color-control ' + className}>
      <span className="color-control-label">{label}</span>
      <button ref={triggerRef} type="button" className="color-picker-trigger" style={{ backgroundColor: value }} aria-label={'Открыть палитру: ' + label} aria-expanded={open} onClick={() => { if (open) closeWithoutSaving(); else { setDraft(value); onPreview?.(value); setOpen(true) } }} />
      <span className="color-value-label">{value.toUpperCase()}</span>
      {open && createPortal(<div className="color-picker-popover color-picker-popover-portal" style={{ left: popoverPosition.left, top: popoverPosition.top }}>
        <div className="color-picker-heading"><span>{label}</span><button type="button" className="color-picker-close" aria-label="Закрыть палитру" onClick={closeWithoutSaving}>×</button></div>
        <div className="color-picker-swatches">{colorSwatches.map((color) => <button key={color} type="button" className={'color-picker-swatch ' + (draft.toLowerCase() === color ? 'active' : '')} style={{ backgroundColor: color }} aria-label={'Цвет ' + color} onMouseEnter={() => onPreview?.(color)} onMouseLeave={() => onPreview?.(draft)} onClick={() => updateDraft(color)} />)}</div>
        <div className="color-picker-custom"><input type="color" aria-label={'Выбрать цвет: ' + label} value={isValid ? draft : value} onChange={(event) => updateDraft(event.target.value)} /><input className="color-hex-input" aria-label={'HEX-код: ' + label} value={draft} maxLength={7} spellCheck={false} onChange={(event) => updateDraft(event.target.value)} /></div>
        <button type="button" className="color-confirm-button" onClick={() => { if (isValid) onChange(draft); onPreview?.(null); setOpen(false) }} disabled={!isValid}>ОК</button>
      </div>, document.body)}
    </div>
  )
}
