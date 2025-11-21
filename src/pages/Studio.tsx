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
import { SplitLayout } from '@components/layout/SplitLayout'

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

    // 创建防抖函数
    let timeoutId: number | undefined
    const debouncedResize = (width: number, height: number) => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
      timeoutId = window.setTimeout(() => {
        rendererRef.current?.updateViewport(width, height)
      }, 150)
    }

    // 创建 ResizeObserver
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
  }, [loadedAudio]) // 当音频加载时重新创建 observer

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
    console.log('Export requested:', options)
    // TODO: Implement export functionality
    alert(`导出功能开发中\n分辨率: ${options.preset.width}x${options.preset.height}\nFPS: ${options.fps}\n码率: ${options.bitrate}Mbps\n水印: ${options.watermark ? '是' : '否'}`)
  }, [])

  // Get current template parameters definition
  const currentTemplateParameters = getTemplateParameters(selectedTemplateId)

  // 如果没有加载音频，显示欢迎页面和上传区域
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

  // 预览内容：Canvas + 控制条
  const previewContent = (
    <div className="h-full flex flex-col">
      {/* Canvas 容器 */}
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

  // 配置内容：模板选择 + 参数调整 + 导出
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
        <ExportPanel
          onExport={handleExport}
          disabled={isLoading}
        />
      </div>
    </div>
  )

  // 使用分栏布局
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
          onModeChange={(mode) => console.log('布局模式变化:', mode)}
          onSplitPositionChange={(pos) => console.log('分隔线位置:', pos)}
        />
      </div>
    </div>
  )
}
