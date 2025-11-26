import { useI18n } from '@lib/i18n'
import { useStore } from '@lib/state/store'
import { useCallback, useEffect, useRef, useState } from 'react'
import { loadAudioFromFile } from '@services/audioLoader'
import { AudioAnalyzer } from '@lib/audio/analyzer'
import { OscilloscopeRenderer } from '@lib/render/oscilloscopeRenderer'
import { getSyncClock } from '@lib/av/syncClock'
import { getAllTemplateMetadata } from '@lib/templates'
import { getTemplateParameters } from '@lib/templates/params'
import UploadArea from '@components/UploadArea'
import PreviewControls from '@components/PreviewControls'
import TemplatePicker from '@components/TemplatePicker'
import ParameterSliders from '@components/ParameterSliders'
import ExportPanel from '@components/ExportPanel'
import ExportProgress from '@components/ExportProgress'
import { SplitLayout } from '@components/layout/SplitLayout'
import { downloadBlob, exportVideo, type ExportProgress as ExportProgressData } from '@services/exporter'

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
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const analyzerRef = useRef<AudioAnalyzer | null>(null)
  const rendererRef = useRef<OscilloscopeRenderer | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const syncClockRef = useRef(getSyncClock(30))
  const resizeObserverRef = useRef<ResizeObserver | null>(null)

  // Template and parameter state
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('xy-lissajous')
  const [templateParams, setTemplateParams] = useState<Record<string, string | number>>({
    color: '#3b82f6',
    thickness: 2,
    sensitivity: 1.0,
  })
  const [isExportPanelOpen, setIsExportPanelOpen] = useState(false)
  const [exportProgress, setExportProgress] = useState<ExportProgressData | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const exportAbortRef = useRef<AbortController | null>(null)

  // Get available templates
  const templates = getAllTemplateMetadata()

  // Initialize analyzer and renderer
  useEffect(() => {
    if (loadedAudio && canvasRef.current && !rendererRef.current) {
      // Create renderer with template support
      rendererRef.current = new OscilloscopeRenderer(canvasRef.current, {
        width: 1920,
        height: 1080,
        backgroundColor: '#0f172a',
        lineColor: '#3b82f6',
        lineWidth: 2,
        glowEnabled: true,
        glowIntensity: 10,
        templateId: selectedTemplateId,
        templateParams,
      })
      rendererRef.current.render({
        timeDomain: new Float32Array(1024),
        energy: 0,
      })

      // Create analyzer
      const analyzer = new AudioAnalyzer({ enableBPM: false })
      void analyzer.loadAudioBuffer(loadedAudio.audioBuffer)
      analyzerRef.current = analyzer

      // Set audio context for sync clock
      syncClockRef.current.setAudioContext(analyzer.getAudioContext())
    }
  }, [loadedAudio, selectedTemplateId, templateParams])

  // Update renderer when template or params change
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.updateOptions({
        templateId: selectedTemplateId,
        templateParams,
      })
    }
  }, [selectedTemplateId, templateParams])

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

  // Setup ResizeObserver for canvas container
  useEffect(() => {
    if (!canvasContainerRef.current || !rendererRef.current) return

    // 闁告帗绋戠紓鎾绘⒓閸欏顫嶉柛鎴ｅГ閺?
    let timeoutId: number | undefined
    const debouncedResize = (width: number, height: number) => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
      timeoutId = window.setTimeout(() => {
        rendererRef.current?.updateViewport(width, height)
      }, 150)
    }

    // 闁告帗绋戠紓?ResizeObserver
    resizeObserverRef.current = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (entry) {
        const { width, height } = entry.contentRect
        debouncedResize(width, height)
      }
    })

    resizeObserverRef.current.observe(canvasContainerRef.current)

    return () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
      resizeObserverRef.current?.disconnect()
    }
  }, [loadedAudio]) // 鐟滅増鎹囬悡鑸碉紣閹存繂顫ｉ弶鐐跺Г濡炲倿鏌屽鍡樼厐闁告帗绋戠紓?observer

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
      resizeObserverRef.current?.disconnect()
    }
  }, [])

  useEffect(() => {
    // Reset export state when switching audio sources
    exportAbortRef.current?.abort()
    setExportProgress(null)
    setExportError(null)
    setIsExporting(false)
    setIsExportPanelOpen(false)
  }, [loadedAudio])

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

  // Handle template selection
  const handleSelectTemplate = useCallback((templateId: string) => {
    setSelectedTemplateId(templateId)
    // Get default params for the selected template
    const template = templates.find(t => t.id === templateId)
    if (template) {
      setTemplateParams(template.defaultParams as Record<string, string | number>)
    }
  }, [templates])

  // Handle parameter change
  const handleParameterChange = useCallback((key: string, value: string | number) => {
    setTemplateParams(prev => ({ ...prev, [key]: value }))
  }, [])

  // Handle export
  const handleExport = useCallback((options: {
    preset: { name: string; width: number; height: number }
    fps: 24 | 30 | 60
    bitrate: number
    watermark: boolean
  }) => {
    if (!loadedAudio) return

    setIsExportPanelOpen(true)
    setExportError(null)
    setExportProgress({
      progress: 0,
      currentFrame: 0,
      totalFrames: Math.max(1, Math.ceil(loadedAudio.metadata.duration * options.fps)),
      estimatedTimeRemaining: loadedAudio.metadata.duration,
      state: 'preparing',
    })

    if (isPlaying) {
      handlePause()
    }

    const controller = new AbortController()
    exportAbortRef.current = controller
    setIsExporting(true)

    void (async () => {
      try {
        const blob = await exportVideo(
          loadedAudio.audioBuffer,
          {
            width: options.preset.width,
            height: options.preset.height,
            fps: options.fps,
            bitrate: options.bitrate,
            format: 'webm',
            backgroundColor: typeof templateParams.background === 'string' ? templateParams.background : '#0f172a',
            lineColor: typeof templateParams.color === 'string' ? templateParams.color : '#3b82f6',
            lineWidth: typeof templateParams.thickness === 'number' ? templateParams.thickness : 2,
            templateId: selectedTemplateId,
            templateParams,
            watermark: options.watermark
              ? { enabled: true, text: 'music-oscilloscope', position: 'bottom-right' }
              : undefined,
            signal: controller.signal,
          },
          (progress) => setExportProgress(progress)
        )

        const baseName = loadedAudio.metadata.fileName?.replace(/\.[^.]+$/, '') || 'oscilloscope'
        const extension = blob.type.includes('mp4') ? 'mp4' : 'webm'
        downloadBlob(blob, `${baseName}-${options.preset.width}x${options.preset.height}.${extension}`)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to export video'
        setExportError(message)
        setExportProgress((prev) => prev ?? {
          progress: 0,
          currentFrame: 0,
          totalFrames: 0,
          estimatedTimeRemaining: 0,
          state: 'error',
          error: message,
        })
      } finally {
        setIsExporting(false)
        exportAbortRef.current = null
      }
    })()
  }, [loadedAudio, isPlaying, handlePause, selectedTemplateId, templateParams])

  const handleCancelExport = useCallback(() => {
    if (exportAbortRef.current) {
      exportAbortRef.current.abort()
      setExportError('Export cancelled')
      setExportProgress((prev) => prev ? { ...prev, state: 'error', error: 'Export cancelled' } : null)
      setIsExporting(false)
      exportAbortRef.current = null
    }
  }, [])
  // Get current template parameters definition
  const currentTemplateParameters = getTemplateParameters(selectedTemplateId)

  // If no audio is loaded, render the welcome screen and upload area
  if (!loadedAudio) {
    return (
      <div className="space-y-6">
        {/* Welcome section */}
        <div className="card">
          <h2 className="text-subheading mb-4">{t('studio.welcome')}</h2>
          <p className="text-body">
            {t('studio.description')}
          </p>
        </div>

        {/* Error display */}
        {error && (
          <div className="card bg-error/20 border-2 border-error">
            <p className="text-error font-semibold">{error}</p>
          </div>
        )}

        {/* Upload area */}
        <UploadArea onFileSelected={handleFileSelected} isLoading={isLoading} />
      </div>
    )
  }

  // 濡澘瀚～宥夊礃閸涱収鍟囬柨娑欘儙anvas + 闁硅矇鍐ㄧ厬闁?
  const previewContent = (
    <div className="h-full flex flex-col">
      {/* Canvas 閻庡湱鎳撳▍?*/}
      <div 
        ref={canvasContainerRef}
        className="flex-1 relative bg-background-secondary overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          width={1920}
          height={1080}
          className="w-full h-full"
          style={{ imageRendering: 'auto', objectFit: 'contain' }}
          data-testid="preview-canvas"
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

      {/* Preview controls */}
      <div className="p-4 bg-background border-t border-border">
        <PreviewControls
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={loadedAudio.metadata.duration}
          onPlay={handlePlay}
          onPause={handlePause}
          onSeek={handleSeek}
          disabled={isLoading}
        />

        <div className="mt-4 flex justify-end">
          <button
            className="btn-primary"
            onClick={() => setIsExportPanelOpen(true)}
            disabled={isLoading || isExporting}
            data-testid="export-button"
          >
            {isExporting ? 'Exporting...' : t('export.export')}
          </button>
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
    </div>
  )

  // 闂佹澘绉堕悿鍡涘礃閸涱収鍟囬柨娑欑鑶╅柡澶婃健閳ь剙顦扮€?+ 闁告瑥鍊归弳鐔烘嫬閸愨晜娈?+ 閻庣數鍘ч崵?
  const configContent = (
    <div className="h-full overflow-y-auto">
      <div className="space-y-6 p-6">
        {/* Template picker */}
        <TemplatePicker
          templates={templates}
          selectedTemplateId={selectedTemplateId}
          onSelectTemplate={handleSelectTemplate}
        />

        {/* Parameter sliders */}
        <ParameterSliders
          parameters={currentTemplateParameters}
          values={templateParams}
          onChange={handleParameterChange}
        />

        {/* Export panel */}
        {isExportPanelOpen ? (
          <ExportPanel
            onExport={handleExport}
            disabled={isLoading || isExporting}
          />
        ) : (
          <div className="card border-dashed border-2 border-border text-sm space-y-2">
            <div className="flex-between">
              <p className="font-medium">{t('export.title')}</p>
              <button
                className="btn-secondary text-sm"
                onClick={() => setIsExportPanelOpen(true)}
              >
                {t('export.export')}
              </button>
            </div>
            <p className="text-text-muted">
              Open the export panel to choose platform presets and quality.
            </p>
          </div>
        )}

        {exportProgress && (
          <ExportProgress
            progress={exportProgress}
            onCancel={isExporting ? handleCancelExport : undefined}
          />
        )}

        {exportError && (
          <div className="card bg-error/20 border-2 border-error">
            <p className="text-error text-sm font-semibold">{exportError}</p>
          </div>
        )}
      </div>
    </div>
  )

  // 濞达綀娉曢弫銈夊礆閸℃鍩夐悽顖氬暙閻?
  return (
    <div className="h-screen flex flex-col">
      {/* Error display */}
      {error && (
        <div className="card bg-error/20 border-2 border-error m-4">
          <p className="text-error font-semibold">{error}</p>
        </div>
      )}

      {/* Split layout container */}
      <div className="flex-1">
        <SplitLayout
          previewContent={previewContent}
          configContent={configContent}
          onModeChange={(mode) => console.log('閻㈩垰鍟惇顒€螣閳ュ磭纭€闁告瑦锚鐎?', mode)}
          onSplitPositionChange={(pos) => console.log('闁告帒妫濆▓褏鐥径鍝ョТ缂?', pos)}
        />
      </div>
    </div>
  )
}

