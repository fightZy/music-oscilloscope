/**
 * ffmpeg.wasm export implementation (fallback)
 * Last resort when MediaRecorder and WebCodecs are unavailable
 */

import type { AudioAnalyzer } from '@lib/audio/analyzer'
import type { OscilloscopeRenderer } from '@lib/render/oscilloscopeRenderer'
import type { ExportOptions, ExportProgressCallback } from './exporter'
import { getCapabilities } from '@lib/env/capabilities'

/**
 * Export video using ffmpeg.wasm (fallback)
 * TODO: Implement when ffmpeg.wasm integration is ready
 */
export async function exportVideoWithFfmpeg(
  _analyzer: AudioAnalyzer,
  _renderer: OscilloscopeRenderer,
  _options: ExportOptions,
  onProgress?: ExportProgressCallback
): Promise<Blob> {
  const capabilities = getCapabilities()

  if (!capabilities.webAssembly) {
    throw new Error('WebAssembly not supported, cannot use ffmpeg.wasm')
  }

  // Placeholder implementation
  // TODO: Implement full ffmpeg.wasm pipeline
  // This would involve:
  // 1. Load ffmpeg.wasm
  // 2. Render frames to raw format
  // 3. Feed frames to ffmpeg
  // 4. Encode to desired format
  // 5. Return encoded blob

  onProgress?.({
    progress: 0,
    currentFrame: 0,
    totalFrames: 0,
    estimatedTimeRemaining: 0,
    state: 'error',
    error: 'ffmpeg.wasm export not yet implemented',
  })

  throw new Error('ffmpeg.wasm export not yet implemented')
}

