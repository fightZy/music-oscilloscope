/**
 * Upload/Drag & Drop component with file validation
 */

import { useCallback, useState } from 'react'
import { useI18n } from '@lib/i18n'
import { validateAudioFile, getSupportedFormats } from '@services/audioLoader'

interface UploadAreaProps {
  onFileSelected: (file: File) => void
  isLoading?: boolean
}

export default function UploadArea({ onFileSelected, isLoading = false }: UploadAreaProps) {
  const { t } = useI18n()
  const [isDragging, setIsDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleFile = useCallback((file: File) => {
    setError(null)
    
    // Validate file
    const validation = validateAudioFile(file)
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid file')
      return
    }

    // Pass to parent
    onFileSelected(file)
  }, [onFileSelected])

  const handleFileInput = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      handleFile(file)
    }
  }, [handleFile])

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((event: React.DragEvent) => {
    console.log('handleDrop');
    
    event.preventDefault()
    setIsDragging(false)

    const file = event.dataTransfer.files[0]
    if (file) {
      handleFile(file)
    }
  }, [handleFile])

  const handleClick = useCallback(() => {
    document.getElementById('audio-file-input')?.click()
  }, [])

  return (
    <div className="space-y-4">
      {/* Upload area */}
      <div
        className={`
          relative border-2 border-dashed rounded-xl p-8 transition-all duration-200 cursor-pointer
          ${isDragging 
            ? 'border-primary bg-primary/10 scale-102' 
            : 'border-surface-hover hover:border-primary hover:bg-surface-hover'
          }
          ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={isLoading ? undefined : handleClick}
      >
        <div className="flex-col-center space-y-4">
          {/* Icon */}
          <div className={`text-6xl transition-transform duration-200 ${isDragging ? 'scale-110' : ''}`}>
            {isLoading ? '⏳' : '🎵'}
          </div>

          {/* Text */}
          <div className="text-center space-y-2">
            <p className="text-body font-medium">
              {isLoading ? 'Loading...' : t('upload.dragDrop')}
            </p>
            <p className="text-caption">
              {t('upload.or')}
            </p>
            <button
              className="btn-primary"
              disabled={isLoading}
              onClick={(e) => {
                e.stopPropagation()
                handleClick()
              }}
            >
              {t('upload.browse')}
            </button>
          </div>

          {/* Supported formats */}
          <div className="text-caption text-center">
            <p>{t('upload.supportedFormats')}</p>
            <p className="font-mono text-xs mt-1">
              {getSupportedFormats().join(', ')}
            </p>
            <p className="text-xs mt-1">{t('upload.maxSize')}</p>
          </div>
        </div>

        {/* Hidden file input */}
        <input
          id="audio-file-input"
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleFileInput}
          disabled={isLoading}
        />
      </div>

      {/* Error display */}
      {error && (
        <div className="card bg-error/20 border-2 border-error">
          <p className="text-error font-semibold">{error}</p>
        </div>
      )}
    </div>
  )
}

