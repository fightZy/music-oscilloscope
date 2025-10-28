/**
 * Browser capability detection and fallback strategies
 */

export interface BrowserCapabilities {
  // Audio capabilities
  webAudio: boolean
  audioWorklet: boolean

  // Canvas capabilities
  canvas2d: boolean
  offscreenCanvas: boolean
  webGL: boolean

  // Video export capabilities
  mediaRecorder: boolean
  webCodecs: boolean
  webAssembly: boolean

  // Storage capabilities
  indexedDB: boolean
  cacheStorage: boolean

  // Performance indicators
  isMobile: boolean
  cores: number
  memory?: number // GB
}

/**
 * Detect all browser capabilities
 */
export function detectCapabilities(): BrowserCapabilities {
  const capabilities: BrowserCapabilities = {
    // Audio
    webAudio: 'AudioContext' in window || 'webkitAudioContext' in window,
    audioWorklet: 'AudioWorklet' in window,

    // Canvas
    canvas2d: (() => {
      try {
        const canvas = document.createElement('canvas')
        return Boolean(canvas.getContext('2d'))
      } catch {
        return false
      }
    })(),
    offscreenCanvas: 'OffscreenCanvas' in window,
    webGL: (() => {
      try {
        const canvas = document.createElement('canvas')
        return Boolean(
          canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
        )
      } catch {
        return false
      }
    })(),

    // Video export
    mediaRecorder: 'MediaRecorder' in window,
    webCodecs: 'VideoEncoder' in window && 'VideoDecoder' in window,
    webAssembly: 'WebAssembly' in window,

    // Storage
    indexedDB: 'indexedDB' in window,
    cacheStorage: 'caches' in window,

    // Performance
    isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    ),
    cores: navigator.hardwareConcurrency ?? 4,
    memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
  }

  return capabilities
}

/**
 * Get recommended quality settings based on capabilities
 */
export function getRecommendedQuality(
  capabilities: BrowserCapabilities
): {
  renderQuality: 'high' | 'medium' | 'low'
  maxFPS: number
  useWorker: boolean
  exportFormat: 'mp4' | 'webm'
} {
  const { isMobile, cores, memory, offscreenCanvas, webCodecs } = capabilities

  // Mobile or low-end device
  if (isMobile || cores < 4 || (memory && memory < 4)) {
    return {
      renderQuality: 'low',
      maxFPS: 24,
      useWorker: false,
      exportFormat: 'webm',
    }
  }

  // Mid-range device
  if (cores < 8 || (memory && memory < 8)) {
    return {
      renderQuality: 'medium',
      maxFPS: 30,
      useWorker: offscreenCanvas,
      exportFormat: webCodecs ? 'mp4' : 'webm',
    }
  }

  // High-end device
  return {
    renderQuality: 'high',
    maxFPS: 60,
    useWorker: offscreenCanvas,
    exportFormat: webCodecs ? 'mp4' : 'webm',
  }
}

/**
 * Check if a specific feature is available
 */
export function hasFeature(feature: keyof BrowserCapabilities): boolean {
  const capabilities = detectCapabilities()
  return capabilities[feature] as boolean
}

/**
 * Get a user-friendly message for missing capabilities
 */
export function getMissingCapabilitiesMessage(
  capabilities: BrowserCapabilities
): string | null {
  if (!capabilities.webAudio) {
    return 'Your browser does not support Web Audio API. Please use a modern browser.'
  }
  if (!capabilities.canvas2d) {
    return 'Your browser does not support Canvas 2D. Please use a modern browser.'
  }
  if (!capabilities.mediaRecorder && !capabilities.webAssembly) {
    return 'Video export is not supported in your browser. Please use Chrome, Firefox, or Safari.'
  }
  return null
}

// Export singleton instance
let cachedCapabilities: BrowserCapabilities | null = null

export function getCapabilities(): BrowserCapabilities {
  if (!cachedCapabilities) {
    cachedCapabilities = detectCapabilities()
  }
  return cachedCapabilities
}

