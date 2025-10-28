/**
 * OffscreenCanvas renderer worker
 * Offloads rendering to a separate thread for better performance
 */

import { OscilloscopeRenderer, RenderData, RenderOptions } from '../render/oscilloscopeRenderer'

let renderer: OscilloscopeRenderer | null = null

// Handle messages from main thread
self.onmessage = (event: MessageEvent) => {
  const { type, payload } = event.data as {
    type: string
    payload: Record<string, unknown>
  }

  switch (type) {
    case 'init':
      handleInit(payload as { canvas: OffscreenCanvas; options: Partial<RenderOptions> })
      break

    case 'render':
      handleRender(payload as { data: RenderData })
      break

    case 'updateOptions':
      handleUpdateOptions(payload as { options: Partial<RenderOptions> })
      break

    case 'resize':
      handleResize(payload as { width: number; height: number })
      break

    case 'dispose':
      handleDispose()
      break

    default:
      console.warn('Unknown worker message type:', type)
  }
}

/**
 * Initialize renderer with OffscreenCanvas
 */
function handleInit(payload: { canvas: OffscreenCanvas; options: Partial<RenderOptions> }) {
  try {
    const { canvas, options } = payload
    renderer = new OscilloscopeRenderer(canvas, options)
    self.postMessage({ type: 'init-success' })
  } catch (error) {
    self.postMessage({
      type: 'error',
      payload: { message: error instanceof Error ? error.message : 'Unknown error' },
    })
  }
}

/**
 * Render a frame
 */
function handleRender(payload: { data: RenderData }) {
  if (!renderer) {
    self.postMessage({ type: 'error', payload: { message: 'Renderer not initialized' } })
    return
  }

  try {
    renderer.render(payload.data)
    const fps = renderer.getFPS()
    self.postMessage({ type: 'render-complete', payload: { fps } })
  } catch (error) {
    self.postMessage({
      type: 'error',
      payload: { message: error instanceof Error ? error.message : 'Render error' },
    })
  }
}

/**
 * Update render options
 */
function handleUpdateOptions(payload: { options: Partial<RenderOptions> }) {
  if (!renderer) return

  renderer.updateOptions(payload.options)
  self.postMessage({ type: 'options-updated' })
}

/**
 * Resize canvas
 */
function handleResize(payload: { width: number; height: number }) {
  if (!renderer) return

  renderer.resize(payload.width, payload.height)
  self.postMessage({ type: 'resize-complete' })
}

/**
 * Cleanup renderer
 */
function handleDispose() {
  if (renderer) {
    renderer.dispose()
    renderer = null
  }
  self.postMessage({ type: 'dispose-complete' })
}

