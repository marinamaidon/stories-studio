import type { ReactNode } from 'react'
import type { CanvasSettings } from './model'
import './Canvas.css'

interface CanvasProps {
  settings: CanvasSettings
  children?: ReactNode
}

export default function Canvas({ settings, children }: CanvasProps) {
  return (
    <section
      className="story-canvas"
      aria-label="Холст истории"
      style={{
        aspectRatio: `${settings.width} / ${settings.height}`,
        backgroundColor: settings.background,
      }}
    >
      {children}
    </section>
  )
}
