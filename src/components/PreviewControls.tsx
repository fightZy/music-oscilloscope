/**
 * Preview control bar (play/pause/seek)
 */

import { useI18n } from '@lib/i18n'
import { useCallback, useEffect, useState } from 'react'

interface PreviewControlsProps {
  isPlaying: boolean
  currentTime: number
  duration: number
  onPlay: () => void
  onPause: () => void
  onSeek: (time: number) => void
  disabled?: boolean
}

export default function PreviewControls({
  isPlaying,
  currentTime,
  duration,
  onPlay,
  onPause,
  onSeek,
  disabled = false,
}: PreviewControlsProps) {
  const { t } = useI18n()
  const [isDragging, setIsDragging] = useState(false)
  const [localTime, setLocalTime] = useState(currentTime)

  useEffect(() => {
    if (!isDragging) {
      setLocalTime(currentTime)
    }
  }, [currentTime, isDragging])

  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      onPause()
    } else {
      onPlay()
    }
  }, [isPlaying, onPlay, onPause])

  const handleSeekStart = useCallback(() => {
    setIsDragging(true)
  }, [])

  const handleSeekChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setLocalTime(parseFloat(event.target.value))
  }, [])

  const handleSeekEnd = useCallback(() => {
    setIsDragging(false)
    onSeek(localTime)
  }, [localTime, onSeek])

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const progress = duration > 0 ? (localTime / duration) * 100 : 0

  return (
    <div className="card">
      <div className="flex items-center gap-4">
        {/* Play/Pause button */}
        <button
          className={`
            w-12 h-12 rounded-full flex-center transition-all
            ${disabled 
              ? 'bg-surface text-text-muted cursor-not-allowed' 
              : 'bg-primary text-white hover:bg-primary-dark active:scale-95'
            }
          `}
          onClick={handlePlayPause}
          disabled={disabled}
          aria-label={isPlaying ? t('preview.pause') : t('preview.play')}
          data-testid={isPlaying ? 'pause-button' : 'play-button'}
        >
          <span className="text-2xl">
            {isPlaying ? '⏸' : '▶'}
          </span>
        </button>

        {/* Time display */}
        <div className="text-caption font-mono min-w-20">
          {formatTime(localTime)}
        </div>

        {/* Seek bar */}
        <div className="flex-1 relative group">
          <input
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={localTime}
            onChange={handleSeekChange}
            onMouseDown={handleSeekStart}
            onMouseUp={handleSeekEnd}
            onTouchStart={handleSeekStart}
            onTouchEnd={handleSeekEnd}
            disabled={disabled}
            data-testid="progress-bar"
            className="w-full h-2 bg-surface-hover rounded-full appearance-none cursor-pointer
              disabled:cursor-not-allowed disabled:opacity-50
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-4
              [&::-webkit-slider-thumb]:h-4
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-primary
              [&::-webkit-slider-thumb]:cursor-pointer
              [&::-webkit-slider-thumb]:transition-all
              [&::-webkit-slider-thumb]:hover:scale-110
              [&::-moz-range-thumb]:w-4
              [&::-moz-range-thumb]:h-4
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:bg-primary
              [&::-moz-range-thumb]:border-0
              [&::-moz-range-thumb]:cursor-pointer
              [&::-moz-range-thumb]:transition-all
              [&::-moz-range-thumb]:hover:scale-110
            "
            aria-label="Seek"
          />
          
          {/* Progress indicator */}
          <div
            className="absolute top-1/2 left-0 h-2 bg-primary rounded-full pointer-events-none -translate-y-1/2"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Duration display */}
        <div className="text-caption font-mono min-w-20 text-right">
          {formatTime(duration)}
        </div>
      </div>
    </div>
  )
}

