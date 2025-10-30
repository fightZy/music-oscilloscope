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

/**
 * Load audio file (alias for loadAudioFromFile for test compatibility)
 */
export interface LoadOptions {
  onProgress?: (progress: number) => void
  signal?: AbortSignal
  skipSignatureCheck?: boolean
}

export interface LoadResult {
  file: File
  arrayBuffer: ArrayBuffer
}

export async function loadAudioFile(
  file: File,
  options?: LoadOptions
): Promise<LoadResult> {
  // Validate file size
  if (file.size === 0) {
    throw new Error('文件为空或已损坏')
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      `文件大小超过限制。最大允许 ${MAX_FILE_SIZE / 1024 / 1024}MB，当前文件 ${(file.size / 1024 / 1024).toFixed(2)}MB`
    )
  }

  // Validate file type
  const supportedTypes = [
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/wave',
    'audio/ogg',
    'audio/mp4',
    'audio/x-m4a',
  ]

  const supportedExtensions = ['.mp3', '.wav', '.ogg', '.m4a']
  const extension = file.name.toLowerCase().match(/\.[^.]+$/)?.[0]
  const extensionValid = extension && supportedExtensions.includes(extension)

  if (!supportedTypes.includes(file.type) && !extensionValid) {
    throw new Error('不支持的文件格式。支持的格式: MP3, WAV, OGG, M4A')
  }

  // Check abort signal
  if (options?.signal?.aborted) {
    throw new Error('操作已取消')
  }

  // Read file as ArrayBuffer
  const reader = new FileReader()
  
  return new Promise((resolve, reject) => {
    let aborted = false

    reader.onprogress = (event) => {
      if (event.lengthComputable && options?.onProgress) {
        const progress = (event.loaded / event.total) * 100
        options.onProgress(progress)
      }
    }

    reader.onload = () => {
      // Check abort first before any validation
      if (aborted) {
        reject(new Error('操作已取消'))
        return
      }

      if (options?.onProgress) {
        options.onProgress(100)
      }

      // Validate the data is not corrupted
      const arrayBuffer = reader.result as ArrayBuffer
      if (!arrayBuffer || arrayBuffer.byteLength === 0) {
        reject(new Error('文件读取失败或数据损坏'))
        return
      }

      // Check if data looks like valid audio (only for certain size files and if not skipped)
      if (!options?.skipSignatureCheck && arrayBuffer.byteLength > 8) {
        const view = new Uint8Array(arrayBuffer)
        // Check for common audio file signatures
        const hasValidSignature =
          // MP3
          (view[0] === 0xff && (view[1] & 0xe0) === 0xe0) ||
          (view[0] === 0x49 && view[1] === 0x44 && view[2] === 0x33) || // ID3
          // WAV/RIFF
          (view[0] === 0x52 && view[1] === 0x49 && view[2] === 0x46 && view[3] === 0x46) ||
          // OGG
          (view[0] === 0x4f && view[1] === 0x67 && view[2] === 0x67 && view[3] === 0x53) ||
          // M4A/MP4
          (view[4] === 0x66 && view[5] === 0x74 && view[6] === 0x79 && view[7] === 0x70)

        if (!hasValidSignature) {
          reject(new Error('文件格式无效或已损坏'))
          return
        }
      }

      resolve({
        file,
        arrayBuffer,
      })
    }

    reader.onerror = () => {
      if (!aborted) {
        reject(new Error('文件读取失败'))
      }
    }

    reader.onabort = () => {
      aborted = true
      reject(new Error('操作已取消'))
    }

    if (options?.signal) {
      options.signal.addEventListener('abort', () => {
        aborted = true
        reader.abort()
      })
    }

    reader.readAsArrayBuffer(file)
  })
}

/**
 * Parse audio data from AudioBuffer
 */
export async function parseAudioData(audioBuffer: AudioBuffer): Promise<AudioMetadata> {
  if (audioBuffer.length === 0 || audioBuffer.duration === 0) {
    throw new Error('音频数据为空')
  }

  const peak = calculatePeak(audioBuffer)

  return {
    duration: audioBuffer.duration,
    sampleRate: audioBuffer.sampleRate,
    numberOfChannels: audioBuffer.numberOfChannels,
    peak,
  }
}

