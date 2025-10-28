/**
 * Frame composition for aspect ratio adaptation
 * Handles letterboxing, pillarboxing, and cropping
 */

export type CompositionMode = 'contain' | 'cover' | 'fill'

export interface CompositionOptions {
  sourceWidth: number
  sourceHeight: number
  targetWidth: number
  targetHeight: number
  mode: CompositionMode
  backgroundColor: string
}

/**
 * Calculate composition dimensions
 */
export function calculateComposition(options: CompositionOptions): {
  sourceX: number
  sourceY: number
  sourceWidth: number
  sourceHeight: number
  destX: number
  destY: number
  destWidth: number
  destHeight: number
} {
  const { sourceWidth, sourceHeight, targetWidth, targetHeight, mode } = options

  const sourceAspect = sourceWidth / sourceHeight
  const targetAspect = targetWidth / targetHeight

  if (mode === 'fill') {
    // Stretch to fill (distort)
    return {
      sourceX: 0,
      sourceY: 0,
      sourceWidth,
      sourceHeight,
      destX: 0,
      destY: 0,
      destWidth: targetWidth,
      destHeight: targetHeight,
    }
  }

  if (mode === 'contain') {
    // Letterbox/pillarbox to fit
    let destWidth = targetWidth
    let destHeight = targetHeight

    if (sourceAspect > targetAspect) {
      // Source is wider - letterbox
      destHeight = targetWidth / sourceAspect
    } else {
      // Source is taller - pillarbox
      destWidth = targetHeight * sourceAspect
    }

    return {
      sourceX: 0,
      sourceY: 0,
      sourceWidth,
      sourceHeight,
      destX: (targetWidth - destWidth) / 2,
      destY: (targetHeight - destHeight) / 2,
      destWidth,
      destHeight,
    }
  }

  // mode === 'cover' - crop to fill
  let srcWidth = sourceWidth
  let srcHeight = sourceHeight
  let srcX = 0
  let srcY = 0

  if (sourceAspect > targetAspect) {
    // Source is wider - crop sides
    srcWidth = sourceHeight * targetAspect
    srcX = (sourceWidth - srcWidth) / 2
  } else {
    // Source is taller - crop top/bottom
    srcHeight = sourceWidth / targetAspect
    srcY = (sourceHeight - srcHeight) / 2
  }

  return {
    sourceX: srcX,
    sourceY: srcY,
    sourceWidth: srcWidth,
    sourceHeight: srcHeight,
    destX: 0,
    destY: 0,
    destWidth: targetWidth,
    destHeight: targetHeight,
  }
}

/**
 * Compose frame with specified aspect ratio
 */
export function composeFrame(
  sourceCanvas: HTMLCanvasElement | OffscreenCanvas,
  targetCanvas: HTMLCanvasElement | OffscreenCanvas,
  options: CompositionOptions
): void {
  const ctx = targetCanvas.getContext('2d')
  if (!ctx) return

  // Clear target
  ctx.fillStyle = options.backgroundColor
  ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height)

  // Calculate composition
  const composition = calculateComposition(options)

  // Draw composed frame
  ctx.drawImage(
    sourceCanvas,
    composition.sourceX,
    composition.sourceY,
    composition.sourceWidth,
    composition.sourceHeight,
    composition.destX,
    composition.destY,
    composition.destWidth,
    composition.destHeight
  )
}

