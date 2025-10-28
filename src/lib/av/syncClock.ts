/**
 * A/V sync clock and time base
 * Ensures audio and visual rendering stay synchronized (< 80ms deviation)
 */

export interface SyncClockState {
  audioTime: number
  videoTime: number
  drift: number // ms
  isPlaying: boolean
}

export class SyncClock {
  private audioContext: AudioContext | null = null
  private audioStartTime: number = 0
  private audioCurrentTime: number = 0
  
  private videoStartTime: number = 0
  private videoCurrentFrame: number = 0
  private videoFPS: number = 30
  
  private isPlaying: boolean = false
  private isPaused: boolean = false
  private pauseTime: number = 0
  
  private maxDrift: number = 80 // ms

  constructor(fps: number = 30) {
    this.videoFPS = fps
  }

  /**
   * Set audio context for sync
   */
  setAudioContext(audioContext: AudioContext): void {
    this.audioContext = audioContext
  }

  /**
   * Start the clock
   */
  start(): void {
    if (this.isPlaying) return

    const now = performance.now()
    
    if (this.isPaused) {
      // Resume from pause
      const pauseDuration = now - this.pauseTime
      this.audioStartTime += pauseDuration
      this.videoStartTime += pauseDuration
      this.isPaused = false
    } else {
      // Start fresh
      this.audioStartTime = now
      this.videoStartTime = now
      this.audioCurrentTime = 0
      this.videoCurrentFrame = 0
    }

    this.isPlaying = true
  }

  /**
   * Pause the clock
   */
  pause(): void {
    if (!this.isPlaying || this.isPaused) return

    this.pauseTime = performance.now()
    this.isPaused = true
    this.isPlaying = false
  }

  /**
   * Stop and reset the clock
   */
  stop(): void {
    this.isPlaying = false
    this.isPaused = false
    this.audioStartTime = 0
    this.videoStartTime = 0
    this.audioCurrentTime = 0
    this.videoCurrentFrame = 0
    this.pauseTime = 0
  }

  /**
   * Update audio time from audio context
   */
  updateAudioTime(): number {
    if (this.audioContext && this.isPlaying) {
      const now = performance.now()
      this.audioCurrentTime = (now - this.audioStartTime) / 1000
      
      // Get actual audio context time if available
      if (this.audioContext.state === 'running') {
        const contextTime = this.audioContext.currentTime
        // Adjust if there's significant drift
        const drift = Math.abs(contextTime - this.audioCurrentTime) * 1000
        if (drift > this.maxDrift) {
          this.audioCurrentTime = contextTime
          this.audioStartTime = now - contextTime * 1000
        }
      }
    }
    
    return this.audioCurrentTime
  }

  /**
   * Get current video time based on frame count
   */
  getVideoTime(): number {
    return this.videoCurrentFrame / this.videoFPS
  }

  /**
   * Get audio time
   */
  getAudioTime(): number {
    return this.audioCurrentTime
  }

  /**
   * Calculate drift between audio and video (ms)
   */
  getDrift(): number {
    const videoTime = this.getVideoTime()
    const drift = (this.audioCurrentTime - videoTime) * 1000
    return drift
  }

  /**
   * Get sync state
   */
  getState(): SyncClockState {
    return {
      audioTime: this.audioCurrentTime,
      videoTime: this.getVideoTime(),
      drift: this.getDrift(),
      isPlaying: this.isPlaying,
    }
  }

  /**
   * Check if sync is within acceptable range
   */
  isInSync(): boolean {
    return Math.abs(this.getDrift()) < this.maxDrift
  }

  /**
   * Advance video frame
   */
  advanceFrame(): void {
    if (this.isPlaying) {
      this.videoCurrentFrame++
    }
  }

  /**
   * Sync video to audio by adjusting frame count
   */
  syncVideoToAudio(): void {
    const drift = this.getDrift()
    
    // If video is behind audio by more than 1 frame, skip a frame
    if (drift > (1000 / this.videoFPS)) {
      this.videoCurrentFrame++
    }
    
    // If video is ahead of audio by more than 1 frame, repeat a frame
    if (drift < -(1000 / this.videoFPS)) {
      this.videoCurrentFrame = Math.max(0, this.videoCurrentFrame - 1)
    }
  }

  /**
   * Seek to specific time (seconds)
   */
  seekTo(timeSeconds: number): void {
    const now = performance.now()
    this.audioStartTime = now - timeSeconds * 1000
    this.videoStartTime = now - timeSeconds * 1000
    this.audioCurrentTime = timeSeconds
    this.videoCurrentFrame = Math.floor(timeSeconds * this.videoFPS)
  }

  /**
   * Set video FPS
   */
  setFPS(fps: number): void {
    this.videoFPS = fps
  }

  /**
   * Set max acceptable drift (ms)
   */
  setMaxDrift(maxDriftMs: number): void {
    this.maxDrift = maxDriftMs
  }

  /**
   * Get current frame number
   */
  getCurrentFrame(): number {
    return this.videoCurrentFrame
  }

  /**
   * Check if playing
   */
  getIsPlaying(): boolean {
    return this.isPlaying
  }
}

/**
 * Create a singleton sync clock instance
 */
let globalSyncClock: SyncClock | null = null

export function getSyncClock(fps?: number): SyncClock {
  if (!globalSyncClock) {
    globalSyncClock = new SyncClock(fps)
  }
  return globalSyncClock
}

export function resetSyncClock(): void {
  if (globalSyncClock) {
    globalSyncClock.stop()
  }
  globalSyncClock = null
}

