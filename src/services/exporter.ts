/**
 * Video export service (MediaRecorder WebM)
 * Main export implementation with fallback support
 */

import { getCapabilities } from '@lib/env/capabilities'
import { OscilloscopeRenderer } from '@lib/render/oscilloscopeRenderer'
import { drawWatermark } from '@lib/render/overlays/watermark'

export interface ExportOptions {
  resolution?: '720p' | '1080p' | '4k'
  width?: number
  height?: number
  fps: 24 | 30 | 60
  bitrate?: number // Mbps
  format?: 'webm' | 'mp4'
  includeAudio?: boolean
  backgroundColor?: string
  lineColor?: string
  lineWidth?: number
  templateId?: string
  templateParams?: Record<string, unknown>
  watermark?: {
    enabled: boolean
    text?: string
    position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  }
  signal?: AbortSignal
}

export interface ExportProgress {
  progress: number // 0-100
  currentFrame: number
  totalFrames: number
  estimatedTimeRemaining: number // seconds
  state: 'preparing' | 'rendering' | 'encoding' | 'complete' | 'error'
  error?: string
  // Optional extra stats for richer UI/diagnostics
  encodedBytes?: number
  estimatedTotalBytes?: number
  averageFps?: number
}

export type ExportProgressCallback = (progress: ExportProgress) => void

const RESOLUTIONS = {
  '720p': { width: 1280, height: 720 },
  '1080p': { width: 1920, height: 1080 },
  '4k': { width: 3840, height: 2160 },
}

const DEFAULT_WATERMARK_TEXT = 'music-oscilloscope'
const RENDER_WEIGHT = 0.9
const ENCODE_WEIGHT = 1 - RENDER_WEIGHT

/**
 * Sample audio data at a specific timestamp to feed the renderer.
 */
function getAudioSliceAtTime(
  audioBuffer: AudioBuffer,
  time: number,
  sampleBuffer: Float32Array
): { samples: Float32Array; energy: number } {
  const startSample = Math.max(0, Math.floor(time * audioBuffer.sampleRate))
  const available = Math.max(0, Math.min(sampleBuffer.length, audioBuffer.length - startSample))

  // Native channel copy is faster than manual loops and avoids per-frame allocations.
  if (available > 0) {
    audioBuffer.copyFromChannel(sampleBuffer, 0, startSample)
    if (available < sampleBuffer.length) {
      sampleBuffer.fill(0, available)
    }
  } else {
    sampleBuffer.fill(0)
  }

  let energySum = 0
  for (let i = 0; i < available; i++) {
    energySum += Math.abs(sampleBuffer[i])
  }

  const energy = available > 0 ? energySum / available : 0

  return { samples: sampleBuffer, energy }
}

function stopTracks(stream: MediaStream): void {
  stream.getTracks().forEach((track) => {
    try {
      track.stop()
    } catch {
      // Ignore stop errors
    }
  })
}

/**
 * Export video using MediaRecorder (WebM)
 */
export async function exportVideoWithMediaRecorder(
  audioBuffer: AudioBuffer,
  options: ExportOptions,
  onProgress?: ExportProgressCallback
): Promise<Blob> {
  const capabilities = getCapabilities()

  if (!capabilities.mediaRecorder) {
    throw new Error('MediaRecorder not supported in this browser')
  }

  if (options.signal?.aborted) {
    throw new Error('Export cancelled')
  }

  const { resolution = '1080p', fps, bitrate = 8 } = options
  const { width, height } = options.width && options.height
    ? { width: options.width, height: options.height }
    : RESOLUTIONS[resolution]

  // Prepare renderer on a dedicated canvas to avoid affecting the on-screen preview
  const canvas = document.createElement('canvas')
  const canvasCtx = canvas.getContext('2d')
  const renderer = new OscilloscopeRenderer(canvas, {
    width,
    height,
    backgroundColor: options.backgroundColor ?? '#0f172a',
    lineColor: options.lineColor ?? '#3b82f6',
    lineWidth: options.lineWidth ?? 2,
    glowEnabled: true,
    glowIntensity: 8,
    templateId: options.templateId,
    templateParams: options.templateParams,
  })

  // Compose MediaStreams
  const canvasStream = canvas.captureStream(fps)
  const audioContext = new (window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)()
  await audioContext.resume()

  const destination = audioContext.createMediaStreamDestination()
  const source = audioContext.createBufferSource()
  source.buffer = audioBuffer
  source.connect(destination)
  source.start()

  // Keep track of the render loop to allow proper teardown.
  let renderRafId: number | null = null
  let renderingFinished = false
  let encodedBytes = 0
  let renderedFrames = 0

  // Sampling strategy: align sample window to frame duration to reduce work while keeping fidelity.
  const samplesPerFrame = Math.max(256, Math.round(audioBuffer.sampleRate / fps))
  const sampleBuffer = new Float32Array(samplesPerFrame)
  const expectedBytesPerSecond = Math.max(
    1,
    ((bitrate * 1_000_000) + (options.includeAudio === false ? 0 : bitrate * 125_000)) / 8
  )
  const estimatedTotalBytes = Math.max(1, Math.round(expectedBytesPerSecond * audioBuffer.duration))
  const encodeTimesliceMs = 500

  // Try to enforce target FPS on the captured track to reduce drift.
  const videoTrack = canvasStream.getVideoTracks()[0]
  if (videoTrack?.applyConstraints) {
    void videoTrack.applyConstraints({ frameRate: fps }).catch(() => {})
  }

  const mixedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...(options.includeAudio === false ? [] : destination.stream.getAudioTracks()),
  ])

  // Create MediaRecorder
  const preferredMime = options.format === 'mp4'
    ? 'video/mp4'
    : 'video/webm;codecs=vp9,opus'
  const fallbackMime = 'video/webm'
  const mimeType = MediaRecorder.isTypeSupported(preferredMime) ? preferredMime : fallbackMime

  const mediaRecorder = new MediaRecorder(mixedStream, {
    mimeType,
    videoBitsPerSecond: bitrate * 1_000_000,
    audioBitsPerSecond: bitrate * 125_000, // rough balance
  })

  const chunks: Blob[] = []
  let stopped = false
  let hasFailure = false
  let failureReason: string | null = null
  let settled = false

  const stopAll = (reason?: string) => {
    if (stopped) return
    stopped = true
    renderingFinished = true
    if (renderRafId !== null) {
      cancelAnimationFrame(renderRafId)
      renderRafId = null
    }
    try {
      if (mediaRecorder.state !== 'inactive') {
        // Flush last chunk to help MediaRecorder write duration metadata.
        try {
          mediaRecorder.requestData()
        } catch {
          // Ignore flush errors
        }
        mediaRecorder.stop()
      }
    } catch {
      // Ignore stop errors
    }
    try {
      source.stop()
    } catch {
      // Ignore stop errors
    }
    destination.disconnect()
    stopTracks(mixedStream)
    audioContext.close().catch(() => {})

    if (reason) {
      hasFailure = true
      failureReason = reason
      onProgress?.({
        progress: 0,
        currentFrame: 0,
        totalFrames: 0,
        estimatedTimeRemaining: 0,
        state: 'error',
        error: reason,
      })
    }
  }

  if (options.signal) {
    options.signal.addEventListener('abort', () => {
      stopAll('Export cancelled')
    })
  }

  mediaRecorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data)
      encodedBytes += event.data.size

      // Provide encoding progress once rendering is over.
      if (renderingFinished && !hasFailure) {
        const encodeProgress = Math.min(1, encodedBytes / estimatedTotalBytes)
        onProgress?.({
          progress: Math.min(
            99.9,
            (RENDER_WEIGHT * 100) + (encodeProgress * ENCODE_WEIGHT * 100)
          ),
          currentFrame: renderedFrames,
          totalFrames,
          estimatedTimeRemaining: Math.max(
            0,
            (estimatedTotalBytes - encodedBytes) / Math.max(expectedBytesPerSecond, 1)
          ),
          state: 'encoding',
          encodedBytes,
          estimatedTotalBytes,
        })
      }
    }
  }

  source.onended = () => {
    stopAll()
  }

  const totalFrames = Math.max(1, Math.ceil(audioBuffer.duration * fps))
  const frameInterval = 1 / fps

  const startTime = performance.now()
  onProgress?.({
    progress: 0,
    currentFrame: 0,
    totalFrames,
    estimatedTimeRemaining: audioBuffer.duration,
    state: 'preparing',
    encodedBytes,
    estimatedTotalBytes,
  })

  // Frame render loop driven by the audio clock to avoid drift/overrun.
  const renderFrames = (): void => {
    let frameIndex = 0
    const startedAt = audioContext.currentTime

    const loop = () => {
      if (options.signal?.aborted) {
        stopAll('Export cancelled')
        return
      }

      const audioElapsed = Math.max(0, audioContext.currentTime - startedAt)
      const targetFrame = Math.min(totalFrames, Math.floor(audioElapsed / frameInterval))

      while (frameIndex < targetFrame && frameIndex < totalFrames) {
        const timestamp = frameIndex * frameInterval
        const { samples, energy } = getAudioSliceAtTime(audioBuffer, timestamp, sampleBuffer)

        renderer.render({
          timeDomain: samples,
          energy,
        })

        if (options.watermark?.enabled && canvasCtx) {
          drawWatermark(canvasCtx, width, height, {
            text: options.watermark.text ?? DEFAULT_WATERMARK_TEXT,
            position: options.watermark.position ?? 'bottom-right',
            fontSize: Math.max(14, Math.floor(width / 60)),
            color: '#ffffff',
            opacity: 0.8,
            padding: Math.max(8, Math.floor(width / 80)),
          })
        }

        frameIndex++
      }

      renderedFrames = frameIndex

      const renderProgress = Math.min(1, frameIndex / totalFrames)
      const progress = Math.min(renderProgress * RENDER_WEIGHT * 100, 99.9)
      const elapsedSeconds = (performance.now() - startTime) / 1000
      const framesRemaining = totalFrames - frameIndex
      const avgTimePerFrame = frameIndex > 0 ? elapsedSeconds / frameIndex : 0
      const renderTimeRemaining = framesRemaining * avgTimePerFrame
      const encodingTimeRemaining = Math.max(
        0,
        (estimatedTotalBytes - encodedBytes) / Math.max(expectedBytesPerSecond, 1)
      )
      const estimatedTimeRemaining = renderTimeRemaining + encodingTimeRemaining

      onProgress?.({
        progress,
        currentFrame: frameIndex,
        totalFrames,
        estimatedTimeRemaining,
        state: 'rendering',
        encodedBytes,
        estimatedTotalBytes,
        averageFps: frameIndex > 0 ? frameIndex / elapsedSeconds : 0,
      })

      if (audioElapsed >= audioBuffer.duration || frameIndex >= totalFrames) {
        renderingFinished = true
        onProgress?.({
          progress: Math.min(99.9, (RENDER_WEIGHT * 100)),
          currentFrame: totalFrames,
          totalFrames,
          estimatedTimeRemaining: Math.max(
            0,
            (estimatedTotalBytes - encodedBytes) / Math.max(expectedBytesPerSecond, 1)
          ),
          state: 'encoding',
          encodedBytes,
          estimatedTotalBytes,
        })
        stopAll()
        return
      }

      renderRafId = requestAnimationFrame(loop)
    }

    renderRafId = requestAnimationFrame(loop)
  }

  return new Promise((resolve, reject) => {
    const resolveOnce = (value: Blob) => {
      if (settled) return
      settled = true
      resolve(value)
    }

    const rejectOnce = (error: Error) => {
      if (settled) return
      settled = true
      reject(error)
    }

    mediaRecorder.onstop = () => {
      if (hasFailure) {
        const message = options.signal?.aborted
          ? 'Export cancelled'
          : failureReason ?? 'Export failed'
        rejectOnce(new Error(message))
        return
      }

      if (options.signal?.aborted) {
        rejectOnce(new Error('Export cancelled'))
        return
      }

      const blob = new Blob(chunks, { type: mimeType })
      encodedBytes = blob.size || encodedBytes
      const elapsedSeconds = (performance.now() - startTime) / 1000
      onProgress?.({
        progress: 100,
        currentFrame: totalFrames,
        totalFrames,
        estimatedTimeRemaining: 0,
        state: 'complete',
        encodedBytes,
        estimatedTotalBytes: Math.max(estimatedTotalBytes, encodedBytes),
        averageFps: renderedFrames > 0 ? renderedFrames / Math.max(elapsedSeconds, 0.001) : undefined,
      })
      resolveOnce(blob)
    }

    mediaRecorder.onerror = (event) => {
      const error = (event as ErrorEvent).error?.message ?? 'Recording failed'
      stopAll(error)
      rejectOnce(new Error(error))
    }

    mediaRecorder.start(encodeTimesliceMs)
    renderFrames()
  })
}

/**
 * Export video (auto-detect best method)
 */
export async function exportVideo(
  audioBuffer: AudioBuffer,
  options: ExportOptions,
  onProgress?: ExportProgressCallback
): Promise<Blob> {
  const capabilities = getCapabilities()

  // Try MediaRecorder first (most compatible)
  if (capabilities.mediaRecorder) {
    return exportVideoWithMediaRecorder(audioBuffer, options, onProgress)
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

