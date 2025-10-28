import { useI18n } from '@lib/i18n'
import { useStore } from '@lib/state/store'
import { useCallback, useEffect, useRef } from 'react'
import { loadAudioFromFile } from '@services/audioLoader'
import { AudioAnalyzer } from '@lib/audio/analyzer'
import { OscilloscopeRenderer } from '@lib/render/oscilloscopeRenderer'
import { getSyncClock } from '@lib/av/syncClock'
import UploadArea from '@components/UploadArea'
import PreviewControls from '@components/PreviewControls'

export default function Studio() {
  const { t } = useI18n()
  const { 
    loadedAudio, 
    isPlaying, 
    error, 
    currentTime,
    setLoadedAudio, 
    setIsPlaying, 
    setCurrentTime,
    setError,
    setIsLoading,
    isLoading,
  } = useStore()
  
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const analyzerRef = useRef<AudioAnalyzer | null>(null)
  const rendererRef = useRef<OscilloscopeRenderer | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const syncClockRef = useRef(getSyncClock(30))

  // Initialize analyzer and renderer
  useEffect(() => {
    if (loadedAudio && canvasRef.current && !rendererRef.current) {
      // Create renderer
      rendererRef.current = new OscilloscopeRenderer(canvasRef.current, {
        width: 1920,
        height: 1080,
        backgroundColor: '#0f172a',
        lineColor: '#3b82f6',
        lineWidth: 2,
        glowEnabled: true,
        glowIntensity: 10,
      })

      // Create analyzer
      const analyzer = new AudioAnalyzer({ enableBPM: false })
      void analyzer.loadAudioBuffer(loadedAudio.audioBuffer)
      analyzerRef.current = analyzer

      // Set audio context for sync clock
      syncClockRef.current.setAudioContext(analyzer.getAudioContext())
    }
  }, [loadedAudio])

  // Animation loop
  useEffect(() => {
    if (!isPlaying || !analyzerRef.current || !rendererRef.current) {
      return
    }

    const animate = () => {
      if (!analyzerRef.current || !rendererRef.current) return

      // Update sync clock
      syncClockRef.current.updateAudioTime()
      syncClockRef.current.advanceFrame()
      syncClockRef.current.syncVideoToAudio()

      // Get analysis data
      const analysisData = analyzerRef.current.getAnalysisData()

      // Render frame
      rendererRef.current.render({
        timeDomain: analysisData.timeDomain,
        frequencyData: analysisData.frequencyData,
        energy: analysisData.energy,
      })

      // Update current time in store
      setCurrentTime(analysisData.currentTime)

      // Continue animation
      animationFrameRef.current = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [isPlaying, setCurrentTime])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (analyzerRef.current) {
        analyzerRef.current.dispose()
      }
      if (rendererRef.current) {
        rendererRef.current.dispose()
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [])

  // Handle file upload
  const handleFileSelected = useCallback(async (file: File) => {
    setIsLoading(true)
    setError(null)

    try {
      const audio = await loadAudioFromFile(file)
      setLoadedAudio(audio)
      
      // Reset analyzer and renderer for new audio
      if (analyzerRef.current) {
        analyzerRef.current.dispose()
        analyzerRef.current = null
      }
      if (rendererRef.current) {
        rendererRef.current.dispose()
        rendererRef.current = null
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audio')
    } finally {
      setIsLoading(false)
    }
  }, [setLoadedAudio, setError, setIsLoading])

  // Handle play
  const handlePlay = useCallback(() => {
    if (!analyzerRef.current) return

    analyzerRef.current.play()
    syncClockRef.current.start()
    setIsPlaying(true)
  }, [setIsPlaying])

  // Handle pause
  const handlePause = useCallback(() => {
    if (!analyzerRef.current) return

    analyzerRef.current.pause()
    syncClockRef.current.pause()
    setIsPlaying(false)
  }, [setIsPlaying])

  // Handle seek
  const handleSeek = useCallback((time: number) => {
    if (!analyzerRef.current || !loadedAudio) return

    // Stop current playback
    analyzerRef.current.stop()
    setIsPlaying(false)

    // Reload audio buffer and seek
    void (async () => {
      if (!analyzerRef.current || !loadedAudio) return
      await analyzerRef.current.loadAudioBuffer(loadedAudio.audioBuffer)
      syncClockRef.current.seekTo(time)
      setCurrentTime(time)
    })()
  }, [loadedAudio, setIsPlaying, setCurrentTime])

  return (
    <div className="space-y-6">
      {/* Welcome section */}
      {!loadedAudio && (
        <div className="card">
          <h2 className="text-subheading mb-4">{t('studio.welcome')}</h2>
          <p className="text-body">
            {t('studio.description')}
          </p>
        </div>
      )}

      {/* Error display */}
      {error && (
        <div className="card bg-error/20 border-2 border-error">
          <p className="text-error font-semibold">{error}</p>
        </div>
      )}

      {/* Upload area - show when no audio loaded */}
      {!loadedAudio && (
        <UploadArea onFileSelected={handleFileSelected} isLoading={isLoading} />
      )}

      {/* Preview container - show when audio loaded */}
      {loadedAudio && (
        <>
          <div className="card">
            <div className="relative bg-background-secondary rounded-lg overflow-hidden" style={{ aspectRatio: '16/9' }}>
              <canvas
                ref={canvasRef}
                width={1920}
                height={1080}
                className="w-full h-full"
                style={{ imageRendering: 'auto' }}
              />

              {/* Playing indicator */}
              {isPlaying && (
                <div className="absolute top-4 right-4 px-3 py-1 bg-primary rounded-full text-white text-sm font-medium">
                  Playing
                </div>
              )}

              {/* FPS counter */}
              {rendererRef.current && (
                <div className="absolute top-4 left-4 px-3 py-1 bg-background/80 rounded-full text-text-muted text-xs font-mono">
                  {rendererRef.current.getFPS()} FPS
                </div>
              )}
            </div>

            {/* Stats display */}
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-text-muted">Duration</div>
                <div className="font-mono">{loadedAudio.metadata.duration.toFixed(2)}s</div>
              </div>
              <div>
                <div className="text-text-muted">Sample Rate</div>
                <div className="font-mono">{loadedAudio.metadata.sampleRate} Hz</div>
              </div>
              <div>
                <div className="text-text-muted">Channels</div>
                <div className="font-mono">{loadedAudio.metadata.numberOfChannels}</div>
              </div>
              <div>
                <div className="text-text-muted">Peak</div>
                <div className="font-mono">{loadedAudio.metadata.peak.toFixed(3)}</div>
              </div>
            </div>
          </div>

          {/* Preview controls */}
          <PreviewControls
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={loadedAudio.metadata.duration}
            onPlay={handlePlay}
            onPause={handlePause}
            onSeek={handleSeek}
            disabled={isLoading}
          />
        </>
      )}
    </div>
  )
}

