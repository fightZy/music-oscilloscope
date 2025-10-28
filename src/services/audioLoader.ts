/**
 * Audio loading service
 * Supports: File upload, drag & drop, microphone input
 */

export interface AudioMetadata {
  duration: number
  sampleRate: number
  numberOfChannels: number
  peak: number
  fileName?: string
  fileSize?: number
}

export interface LoadedAudio {
  audioBuffer: AudioBuffer
  metadata: AudioMetadata
  blob?: Blob
}

const MAX_FILE_SIZE = 200 * 1024 * 1024 // 200MB
const SUPPORTED_FORMATS = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/m4a']

/**
 * Load audio from File object
 */
export async function loadAudioFromFile(file: File): Promise<LoadedAudio> {
  // Validate file size
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`)
  }

  // Validate file type
  if (!SUPPORTED_FORMATS.some((format) => file.type.includes(format.split('/')[1] ?? ''))) {
    throw new Error(`Unsupported format: ${file.type}`)
  }

  // Read file as ArrayBuffer
  const arrayBuffer = await file.arrayBuffer()

  // Decode audio data
  const audioContext = new (window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)()
  const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)

  // Calculate peak amplitude
  const peak = calculatePeak(audioBuffer)

  // Create metadata
  const metadata: AudioMetadata = {
    duration: audioBuffer.duration,
    sampleRate: audioBuffer.sampleRate,
    numberOfChannels: audioBuffer.numberOfChannels,
    peak,
    fileName: file.name,
    fileSize: file.size,
  }

  return {
    audioBuffer,
    metadata,
    blob: file,
  }
}

/**
 * Load audio from blob (e.g., drag & drop)
 */
export async function loadAudioFromBlob(blob: Blob): Promise<LoadedAudio> {
  const file = new File([blob], 'audio.mp3', { type: blob.type })
  return loadAudioFromFile(file)
}

/**
 * Load audio from URL (future use)
 */
export async function loadAudioFromURL(url: string): Promise<LoadedAudio> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to fetch audio: ${response.statusText}`)
  }

  const blob = await response.blob()
  return loadAudioFromBlob(blob)
}

/**
 * Load audio from microphone (live recording)
 */
export async function loadAudioFromMicrophone(
  durationSeconds: number = 30
): Promise<LoadedAudio> {
  // Request microphone access
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })

  // Create recorder
  const mediaRecorder = new MediaRecorder(stream)
  const chunks: Blob[] = []

  // Collect audio chunks
  mediaRecorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data)
    }
  }

  // Start recording
  mediaRecorder.start()

  // Wait for duration or manual stop
  await new Promise<void>((resolve) => {
    setTimeout(() => {
      mediaRecorder.stop()
    }, durationSeconds * 1000)

    mediaRecorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop())
      resolve()
    }
  })

  // Create blob from chunks
  const blob = new Blob(chunks, { type: 'audio/webm' })
  return loadAudioFromBlob(blob)
}

/**
 * Calculate peak amplitude across all channels
 */
function calculatePeak(audioBuffer: AudioBuffer): number {
  let peak = 0

  for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
    const data = audioBuffer.getChannelData(channel)
    for (let i = 0; i < data.length; i++) {
      const abs = Math.abs(data[i] ?? 0)
      if (abs > peak) {
        peak = abs
      }
    }
  }

  return peak
}

/**
 * Validate if file can be loaded
 */
export function validateAudioFile(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`,
    }
  }

  if (!SUPPORTED_FORMATS.some((format) => file.type.includes(format.split('/')[1] ?? ''))) {
    return {
      valid: false,
      error: `Unsupported format: ${file.type}. Supported: MP3, WAV, OGG, M4A`,
    }
  }

  return { valid: true }
}

/**
 * Get supported formats list
 */
export function getSupportedFormats(): string[] {
  return ['MP3', 'WAV', 'OGG', 'M4A']
}

