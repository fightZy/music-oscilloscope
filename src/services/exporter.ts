/**
 * Video export service (MediaRecorder WebM)
 * Main export implementation with fallback support
 */

import type { AudioAnalyzer } from '@lib/audio/analyzer'
import type { OscilloscopeRenderer } from '@lib/render/oscilloscopeRenderer'
import { getCapabilities } from '@lib/env/capabilities'

export interface ExportOptions {
  resolution: '720p' | '1080p' | '4k'
  fps: 24 | 30 | 60
  bitrate?: number // Mbps
  format?: 'webm' | 'mp4'
  includeAudio?: boolean
}

export interface ExportProgress {
  progress: number // 0-100
  currentFrame: number
  totalFrames: number
  estimatedTimeRemaining: number // seconds
  state: 'preparing' | 'rendering' | 'encoding' | 'complete' | 'error'
  error?: string
}

export type ExportProgressCallback = (progress: ExportProgress) => void

const RESOLUTIONS = {
  '720p': { width: 1280, height: 720 },
  '1080p': { width: 1920, height: 1080 },
  '4k': { width: 3840, height: 2160 },
}

/**
 * Export video using MediaRecorder (WebM)
 */
export async function exportVideoWithMediaRecorder(
  analyzer: AudioAnalyzer,
  _renderer: OscilloscopeRenderer,
  options: ExportOptions,
  onProgress?: ExportProgressCallback
): Promise<Blob> {
  const capabilities = getCapabilities()

  if (!capabilities.mediaRecorder) {
    throw new Error('MediaRecorder not supported in this browser')
  }

  const { resolution, fps, bitrate = 8 } = options
  const { width, height } = RESOLUTIONS[resolution]

  // Create canvas for rendering (HTMLCanvasElement for captureStream support)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Failed to get 2D context')
  }

  // Get audio context
  const audioContext = analyzer.getAudioContext()
  const audioBuffer = analyzer.getAnalysisData()

  // Create MediaStream from canvas
  const canvasStream = canvas.captureStream(fps)

  // Create MediaRecorder
  const mimeType = 'video/webm;codecs=vp9,opus'
  const mediaRecorder = new MediaRecorder(canvasStream, {
    mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : 'video/webm',
    videoBitsPerSecond: bitrate * 1000000,
  })

  const chunks: Blob[] = []

  mediaRecorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data)
    }
  }

  // Start recording
  return new Promise((resolve, reject) => {
    let frameCount = 0
    const duration = audioBuffer.timeDomain.length / audioContext.sampleRate
    const totalFrames = Math.floor(duration * fps)
    const frameInterval = 1000 / fps
    let lastFrameTime = performance.now()
    const startTime = performance.now()

    mediaRecorder.onstart = () => {
      onProgress?.({
        progress: 0,
        currentFrame: 0,
        totalFrames,
        estimatedTimeRemaining: duration,
        state: 'rendering',
      })
    }

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' })
      onProgress?.({
        progress: 100,
        currentFrame: totalFrames,
        totalFrames,
        estimatedTimeRemaining: 0,
        state: 'complete',
      })
      resolve(blob)
    }

    mediaRecorder.onerror = (event) => {
      const error = (event as ErrorEvent).error?.message ?? 'Recording failed'
      onProgress?.({
        progress: 0,
        currentFrame: 0,
        totalFrames,
        estimatedTimeRemaining: 0,
        state: 'error',
        error,
      })
      reject(new Error(error))
    }

    // Render frames
    const renderFrame = () => {
      if (frameCount >= totalFrames) {
        mediaRecorder.stop()
        return
      }

      const now = performance.now()
      const elapsed = now - lastFrameTime

      if (elapsed >= frameInterval) {
        // Get analysis data at current time
        const data = analyzer.getAnalysisData()

        // Render to canvas
        ctx.fillStyle = '#0f172a'
        ctx.fillRect(0, 0, width, height)

        // Draw waveform (simplified)
        const sliceWidth = width / data.timeDomain.length
        ctx.strokeStyle = '#3b82f6'
        ctx.lineWidth = 2
        ctx.beginPath()

        for (let i = 0; i < data.timeDomain.length; i++) {
          const sample = data.timeDomain[i] ?? 0
          const x = i * sliceWidth
          const y = height / 2 + sample * height / 2

          if (i === 0) {
            ctx.moveTo(x, y)
          } else {
            ctx.lineTo(x, y)
          }
        }

        ctx.stroke()

        frameCount++
        lastFrameTime = now

        // Update progress
        const progress = (frameCount / totalFrames) * 100
        const elapsedSeconds = (now - startTime) / 1000
        const framesRemaining = totalFrames - frameCount
        const avgTimePerFrame = elapsedSeconds / frameCount
        const estimatedTimeRemaining = framesRemaining * avgTimePerFrame

        onProgress?.({
          progress,
          currentFrame: frameCount,
          totalFrames,
          estimatedTimeRemaining,
          state: 'rendering',
        })
      }

      requestAnimationFrame(renderFrame)
    }

    mediaRecorder.start()
    renderFrame()
  })
}

/**
 * Export video (auto-detect best method)
 */
export async function exportVideo(
  analyzer: AudioAnalyzer,
  renderer: OscilloscopeRenderer,
  options: ExportOptions,
  onProgress?: ExportProgressCallback
): Promise<Blob> {
  const capabilities = getCapabilities()

  // Try MediaRecorder first (most compatible)
  if (capabilities.mediaRecorder) {
    return exportVideoWithMediaRecorder(analyzer, renderer, options, onProgress)
  }

  // Fallback to WebCodecs or ffmpeg.wasm (implemented in separate files)
  throw new Error('No export method available. Please use a modern browser.')
}

/**
 * Download blob as file
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

