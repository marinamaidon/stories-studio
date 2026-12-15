import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { FRAME_BACKGROUND, type CanvasSettings } from './model'
import './Canvas.css'

interface CanvasProps {
  settings: CanvasSettings
  children?: ReactNode
}

export default function Canvas({ settings, children }: CanvasProps) {
  const canvasRef = useRef<HTMLElement>(null)
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    const area = canvas?.parentElement
    if (!canvas || !area) return

    const updateSize = () => {
      const availableWidth = area.clientWidth
      const availableHeight = area.clientHeight
      if (!availableWidth || !availableHeight) return

      const scale = Math.min(
        availableWidth / settings.width,
        availableHeight / settings.height,
      )
      setDisplaySize({
        width: Math.round(settings.width * scale),
        height: Math.round(settings.height * scale),
      })
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(area)
    return () => observer.disconnect()
  }, [settings.width, settings.height])

  return (
    <section
      ref={canvasRef}
      className="story-canvas"
      aria-label="Холст истории"
      style={{
        width: displaySize.width || undefined,
        height: displaySize.height || undefined,
        aspectRatio: `${settings.width} / ${settings.height}`,
        backgroundColor: settings.background || FRAME_BACKGROUND,
      }}
    >
      {children}
    </section>
  )
}
