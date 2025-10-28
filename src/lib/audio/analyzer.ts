/**
 * Audio analysis pipeline
 * Provides: Time domain, frequency domain, energy, optional BPM
 */

export interface AudioAnalysisData {
  // Time domain (waveform)
  timeDomain: Float32Array
  // Frequency domain (spectrum)
  frequencyData: Uint8Array
  // Energy level (0-1)
  energy: number
  // Current time
  currentTime: number
  // Optional BPM (if enabled)
  bpm?: number
}

export interface AnalyzerOptions {
  fftSize?: number // Default: 2048
  smoothingTimeConstant?: number // Default: 0.8
  minDecibels?: number // Default: -90
  maxDecibels?: number // Default: -10
  enableBPM?: boolean // Default: false (expensive)
}

export class AudioAnalyzer {
  private audioContext: AudioContext
  private analyser: AnalyserNode
  private source: AudioBufferSourceNode | null = null
  private gainNode: GainNode
  
  private timeDomainData: Float32Array
  private frequencyData: Uint8Array
  
  private startTime: number = 0
  private pauseTime: number = 0
  private isPaused: boolean = false
  
  private options: Required<AnalyzerOptions>
  
  // BPM detection
  private bpmEnabled: boolean
  private bpmValue: number | undefined

  constructor(options: AnalyzerOptions = {}) {
    this.options = {
      fftSize: options.fftSize ?? 2048,
      smoothingTimeConstant: options.smoothingTimeConstant ?? 0.8,
      minDecibels: options.minDecibels ?? -90,
      maxDecibels: options.maxDecibels ?? -10,
      enableBPM: options.enableBPM ?? false,
    }

    this.bpmEnabled = this.options.enableBPM

    // Create audio context
    this.audioContext = new (window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)()

    // Create analyser node
    this.analyser = this.audioContext.createAnalyser()
    this.analyser.fftSize = this.options.fftSize
    this.analyser.smoothingTimeConstant = this.options.smoothingTimeConstant
    this.analyser.minDecibels = this.options.minDecibels
    this.analyser.maxDecibels = this.options.maxDecibels

    // Create gain node
    this.gainNode = this.audioContext.createGain()
    this.gainNode.gain.value = 1.0

    // Connect nodes
    this.analyser.connect(this.gainNode)
    this.gainNode.connect(this.audioContext.destination)

    // Initialize data arrays
    this.timeDomainData = new Float32Array(this.analyser.frequencyBinCount)
    this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount)
  }

  /**
   * Load and play audio buffer
   */
  async loadAudioBuffer(audioBuffer: AudioBuffer): Promise<void> {
    // Stop current playback if any
    this.stop()

    // Create buffer source
    this.source = this.audioContext.createBufferSource()
    this.source.buffer = audioBuffer
    this.source.connect(this.analyser)

    // Estimate BPM if enabled
    if (this.bpmEnabled) {
      this.bpmValue = await this.estimateBPM(audioBuffer)
    }
  }

  /**
   * Start playback
   */
  play(): void {
    if (!this.source) {
      throw new Error('No audio buffer loaded')
    }

    if (this.audioContext.state === 'suspended') {
      void this.audioContext.resume()
    }

    if (this.isPaused) {
      // Resume from pause
      this.startTime = this.audioContext.currentTime - this.pauseTime
      this.isPaused = false
    } else {
      // Start from beginning
      this.startTime = this.audioContext.currentTime
      this.source.start(0)
    }
  }

  /**
   * Pause playback
   */
  pause(): void {
    if (!this.source || this.isPaused) return

    this.pauseTime = this.audioContext.currentTime - this.startTime
    this.isPaused = true
    void this.audioContext.suspend()
  }

  /**
   * Stop playback
   */
  stop(): void {
    if (this.source) {
      try {
        this.source.stop()
      } catch {
        // Already stopped
      }
      this.source.disconnect()
      this.source = null
    }

    this.startTime = 0
    this.pauseTime = 0
    this.isPaused = false
  }

  /**
   * Get current analysis data
   */
  getAnalysisData(): AudioAnalysisData {
    // Get time domain data (waveform)
    // @ts-expect-error - Web Audio API type compatibility
    this.analyser.getFloatTimeDomainData(this.timeDomainData)

    // Get frequency data (spectrum)
    // @ts-expect-error - Web Audio API type compatibility
    this.analyser.getByteFrequencyData(this.frequencyData)

    // Calculate energy level
    const energy = this.calculateEnergy(this.frequencyData)

    // Get current time
    const currentTime = this.isPaused
      ? this.pauseTime
      : this.audioContext.currentTime - this.startTime

    return {
      timeDomain: this.timeDomainData,
      frequencyData: this.frequencyData,
      energy,
      currentTime,
      bpm: this.bpmValue,
    }
  }

  /**
   * Calculate energy level from frequency data (0-1)
   */
  private calculateEnergy(frequencyData: Uint8Array): number {
    let sum = 0
    for (let i = 0; i < frequencyData.length; i++) {
      sum += (frequencyData[i] ?? 0) / 255
    }
    return sum / frequencyData.length
  }

  /**
   * Estimate BPM (optional, expensive)
   * Uses simple energy-based beat detection with autocorrelation
   */
  private async estimateBPM(audioBuffer: AudioBuffer): Promise<number | undefined> {
    try {
      // Get channel data
      const channelData = audioBuffer.getChannelData(0)
      const sampleRate = audioBuffer.sampleRate

      // Downsample for performance
      const downsampleFactor = 8
      const downsampledLength = Math.floor(channelData.length / downsampleFactor)
      const downsampledData = new Float32Array(downsampledLength)

      for (let i = 0; i < downsampledLength; i++) {
        downsampledData[i] = channelData[i * downsampleFactor] ?? 0
      }

      // Calculate energy envelope
      const windowSize = Math.floor(sampleRate / downsampleFactor / 10) // 100ms windows
      const energyEnvelope: number[] = []

      for (let i = 0; i < downsampledData.length - windowSize; i += windowSize) {
        let energy = 0
        for (let j = 0; j < windowSize; j++) {
          const sample = downsampledData[i + j] ?? 0
          energy += sample * sample
        }
        energyEnvelope.push(Math.sqrt(energy / windowSize))
      }

      // Autocorrelation to find periodicity
      const minBPM = 60
      const maxBPM = 180
      const minPeriod = Math.floor((60 / maxBPM) * (sampleRate / downsampleFactor / windowSize))
      const maxPeriod = Math.floor((60 / minBPM) * (sampleRate / downsampleFactor / windowSize))

      let maxCorrelation = 0
      let bestPeriod = 0

      for (let period = minPeriod; period < maxPeriod && period < energyEnvelope.length / 2; period++) {
        let correlation = 0
        for (let i = 0; i < energyEnvelope.length - period; i++) {
          correlation += (energyEnvelope[i] ?? 0) * (energyEnvelope[i + period] ?? 0)
        }

        if (correlation > maxCorrelation) {
          maxCorrelation = correlation
          bestPeriod = period
        }
      }

      // Convert period to BPM
      if (bestPeriod > 0) {
        const bpm = 60 / (bestPeriod * windowSize / (sampleRate / downsampleFactor))
        return Math.round(bpm)
      }

      return undefined
    } catch (error) {
      console.warn('BPM estimation failed:', error)
      return undefined
    }
  }

  /**
   * Set volume (0-1)
   */
  setVolume(volume: number): void {
    this.gainNode.gain.value = Math.max(0, Math.min(1, volume))
  }

  /**
   * Get audio context
   */
  getAudioContext(): AudioContext {
    return this.audioContext
  }

  /**
   * Cleanup resources
   */
  dispose(): void {
    this.stop()
    this.analyser.disconnect()
    this.gainNode.disconnect()
    void this.audioContext.close()
  }
}

