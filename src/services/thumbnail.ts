/**
 * Thumbnail generation for shareable videos
 */

export interface ThumbnailOptions {
  width: number
  height: number
  quality?: number // 0-1
}

/**
 * Generate thumbnail from canvas
 */
export function generateThumbnail(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  options: ThumbnailOptions
): Promise<Blob> {
  const { width, height, quality = 0.8 } = options

  // Create thumbnail canvas
  const thumbCanvas = new OffscreenCanvas(width, height)
  const ctx = thumbCanvas.getContext('2d')
  
  if (!ctx) {
    throw new Error('Failed to get 2D context')
  }

  // Draw scaled down version
  ctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, width, height)

  // Convert to blob
  return thumbCanvas.convertToBlob({
    type: 'image/jpeg',
    quality,
  })
}

/**
 * Generate thumbnail data URL
 */
export async function generateThumbnailDataURL(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  options: ThumbnailOptions
): Promise<string> {
  const blob = await generateThumbnail(canvas, options)
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

