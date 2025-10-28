/**
 * Watermark overlay renderer
 */

export interface WatermarkOptions {
  text: string
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  fontSize: number
  color: string
  opacity: number
  padding: number
}

/**
 * Draw watermark on canvas
 */
export function drawWatermark(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  options: WatermarkOptions
): void {
  const { text, position, fontSize, color, opacity, padding } = options

  // Save context state
  ctx.save()

  // Set text properties
  ctx.font = `${fontSize}px sans-serif`
  ctx.fillStyle = color
  ctx.globalAlpha = opacity
  ctx.textBaseline = 'top'

  // Measure text
  const metrics = ctx.measureText(text)
  const textWidth = metrics.width

  // Calculate position
  let x = padding
  let y = padding

  switch (position) {
    case 'top-right':
      x = width - textWidth - padding
      y = padding
      break
    case 'bottom-left':
      x = padding
      y = height - fontSize - padding
      break
    case 'bottom-right':
      x = width - textWidth - padding
      y = height - fontSize - padding
      break
    // 'top-left' is default
  }

  // Draw text
  ctx.fillText(text, x, y)

  // Restore context state
  ctx.restore()
}

