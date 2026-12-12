export type TemplateId = 'classic' | 'focus' | 'editorial'

export function getGridComposition(count: number, template: TemplateId, width: number, height: number, gap: number) {
  const placements: { column: string; row: string }[] = []
  const cells: { x: number; y: number; width: number; height: number }[] = []
  if (template === 'focus' && count > 1) {
    const rows = count - 1
    const leftWidth = (width - gap) * 1.35 / 2.35
    const rightWidth = width - gap - leftWidth
    const rowHeight = (height - gap * (rows - 1)) / rows
    placements.push({ column: '1', row: `1 / span ${rows}` })
    cells.push({ x: 0, y: 0, width: leftWidth, height })
    for (let index = 1; index < count; index++) {
      placements.push({ column: '2', row: String(index) })
      cells.push({ x: leftWidth + gap, y: (index - 1) * (rowHeight + gap), width: rightWidth, height: rowHeight })
    }
    return { columns: '1.35fr 1fr', rows: `repeat(${rows}, minmax(0, 1fr))`, placements, cells }
  }
  if (template === 'editorial' && count > 1) {
    const bottomCount = count - 1
    const columns = Math.min(2, bottomCount)
    const bottomRows = Math.ceil(bottomCount / columns)
    const topHeight = (height - gap * bottomRows) * 1.2 / (1.2 + bottomRows)
    const bottomHeight = (height - gap * bottomRows - topHeight) / bottomRows
    const columnWidth = (width - gap * (columns - 1)) / columns
    placements.push({ column: `1 / span ${columns}`, row: '1' })
    cells.push({ x: 0, y: 0, width, height: topHeight })
    for (let index = 1; index < count; index++) {
      const slot = index - 1
      const column = slot % columns
      const row = Math.floor(slot / columns)
      placements.push({ column: String(column + 1), row: String(row + 2) })
      cells.push({ x: column * (columnWidth + gap), y: topHeight + gap + row * (bottomHeight + gap), width: columnWidth, height: bottomHeight })
    }
    return { columns: `repeat(${columns}, minmax(0, 1fr))`, rows: `1.2fr repeat(${bottomRows}, minmax(0, 1fr))`, placements, cells }
  }
  const columns = Math.min(2, count)
  const rows = Math.ceil(count / columns)
  const cellWidth = (width - gap * (columns - 1)) / columns
  const cellHeight = (height - gap * (rows - 1)) / rows
  for (let index = 0; index < count; index++) {
    const column = index % columns
    const row = Math.floor(index / columns)
    placements.push({ column: String(column + 1), row: String(row + 1) })
    cells.push({ x: column * (cellWidth + gap), y: row * (cellHeight + gap), width: cellWidth, height: cellHeight })
  }
  return { columns: `repeat(${columns}, minmax(0, 1fr))`, rows: `repeat(${rows}, minmax(0, 1fr))`, placements, cells }
}
