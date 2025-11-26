/**
 * Export panel with platform presets and settings
 */

import { useState } from 'react'
import { useI18n } from '@lib/i18n'
import { PLATFORM_PRESETS, type PlatformPreset } from '@lib/export/presets'

interface ExportPanelProps {
  onExport: (options: {
    preset: PlatformPreset
    fps: 24 | 30 | 60
    bitrate: number
    watermark: boolean
  }) => void
  disabled?: boolean
}

export default function ExportPanel({ onExport, disabled = false }: ExportPanelProps) {
  const { t } = useI18n()
  const [selectedPreset, setSelectedPreset] = useState<PlatformPreset>(PLATFORM_PRESETS[0]!)
  const [fps, setFps] = useState<24 | 30 | 60>(30)
  const [bitrate, setBitrate] = useState(8)
  const [watermark, setWatermark] = useState(false)

  const handleExport = () => {
    onExport({ preset: selectedPreset, fps, bitrate, watermark })
  }

  return (
    <div className="card space-y-6" data-testid="export-panel">
      <h3 className="text-subheading">{t('export.title')}</h3>

      {/* Platform presets */}
      <div className="space-y-2">
        <label className="text-sm text-text-secondary">Platform</label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {PLATFORM_PRESETS.map((preset) => (
            <button
              key={preset.id}
              className={`
                p-3 rounded-lg border-2 text-left transition-all
                ${selectedPreset.id === preset.id
                  ? 'border-primary bg-primary/10'
                  : 'border-surface-hover hover:border-primary/50 hover:bg-surface-hover'
                }
              `}
              onClick={() => setSelectedPreset(preset)}
            >
              <div className="font-semibold text-sm">{preset.name}</div>
              <div className="text-xs text-text-muted">
                {preset.width}x{preset.height} ({preset.aspectRatio})
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* FPS */}
      <div className="space-y-2">
        <div className="flex-between text-sm">
          <label className="text-text-secondary">{t('export.fps')}</label>
          <span className="font-mono text-primary">{fps}</span>
        </div>
        <div className="flex gap-2">
          {[24, 30, 60].map((value) => (
            <button
              key={value}
              className={`
                flex-1 py-2 rounded-lg border-2 transition-all
                ${fps === value
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-surface-hover hover:border-primary/50'
                }
              `}
              onClick={() => setFps(value as 24 | 30 | 60)}
            >
              {value} FPS
            </button>
          ))}
        </div>
      </div>

      {/* Bitrate */}
      <div className="space-y-2">
        <div className="flex-between text-sm">
          <label className="text-text-secondary">Bitrate</label>
          <span className="font-mono text-primary">{bitrate} Mbps</span>
        </div>
        <input
          type="range"
          min={2}
          max={20}
          step={1}
          value={bitrate}
          onChange={(e) => setBitrate(parseInt(e.target.value))}
          className="w-full"
        />
      </div>

      {/* Watermark */}
      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={watermark}
          onChange={(e) => setWatermark(e.target.checked)}
          className="w-4 h-4 accent-primary cursor-pointer"
        />
        <span className="text-sm text-text-secondary">Add watermark</span>
      </label>

      {/* Export button */}
      <button
        className="btn-primary w-full"
        onClick={handleExport}
        disabled={disabled}
        data-testid="confirm-export-button"
      >
        {t('export.export')}
      </button>
    </div>
  )
}

