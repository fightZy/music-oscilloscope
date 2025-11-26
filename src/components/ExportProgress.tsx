/**
 * Export progress and remaining time estimation UI
 */

import { useI18n } from '@lib/i18n'
import type { ExportProgress as ExportProgressData } from '@services/exporter'

interface ExportProgressProps {
  progress: ExportProgressData
  onCancel?: () => void
}

export default function ExportProgress({ progress, onCancel }: ExportProgressProps) {
  const { t } = useI18n()

  const formatTime = (seconds: number): string => {
    if (seconds < 60) {
      return `${Math.ceil(seconds)}s`
    }
    const mins = Math.floor(seconds / 60)
    const secs = Math.ceil(seconds % 60)
    return `${mins}m ${secs}s`
  }

  const getStateLabel = (state: ExportProgressData['state']): string => {
    switch (state) {
      case 'preparing':
        return 'Preparing...'
      case 'rendering':
        return 'Rendering...'
      case 'encoding':
        return 'Encoding...'
      case 'complete':
        return 'Complete!'
      case 'error':
        return 'Error'
      default:
        return 'Processing...'
    }
  }

  return (
    <div className="card" data-testid="export-progress">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex-between">
          <h3 className="text-subheading">{t('export.exporting')}</h3>
          {progress.state !== 'complete' && progress.state !== 'error' && onCancel && (
            <button
              className="btn-secondary text-sm"
              onClick={onCancel}
            >
              Cancel
            </button>
          )}
        </div>

        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex-between text-sm" data-testid="export-progress-text">
            <span className="text-text-secondary">{getStateLabel(progress.state)}</span>
            <span className="font-mono text-primary">{Math.round(progress.progress)}%</span>
          </div>
          
          <div className="relative h-2 bg-surface-hover rounded-full overflow-hidden">
            <div
              className={`absolute inset-y-0 left-0 rounded-full transition-all duration-300 ${
                progress.state === 'error' 
                  ? 'bg-error' 
                  : progress.state === 'complete'
                  ? 'bg-success'
                  : 'bg-primary'
              }`}
              style={{ width: `${progress.progress}%` }}
            />
          </div>
        </div>

        {/* Stats */}
        {progress.state !== 'complete' && progress.state !== 'error' && (
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-text-muted">Frames</div>
              <div className="font-mono">
                {progress.currentFrame} / {progress.totalFrames}
              </div>
            </div>
            <div>
              <div className="text-text-muted">Time Remaining</div>
              <div className="font-mono">
                {formatTime(progress.estimatedTimeRemaining)}
              </div>
            </div>
          </div>
        )}

        {/* Error message */}
        {progress.state === 'error' && progress.error && (
          <div className="p-3 bg-error/20 border border-error rounded-lg">
            <p className="text-error text-sm font-medium">{progress.error}</p>
          </div>
        )}

        {/* Success message */}
        {progress.state === 'complete' && (
          <div className="p-3 bg-success/20 border border-success rounded-lg" data-testid="export-success">
            <p className="text-success text-sm font-medium">
              Export completed successfully!
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

