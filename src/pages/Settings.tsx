/**
 * Settings page with cache cleanup
 */

import { useState } from 'react'
import {
  getCacheInfo,
  clearAllCaches,
  clearExportCache,
  formatBytes,
  type CacheInfo,
} from '@lib/storage/cacheCleanup'

export default function Settings() {
  const [cacheInfo, setCacheInfo] = useState<CacheInfo | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const loadCacheInfo = async () => {
    setIsLoading(true)
    try {
      const info = await getCacheInfo()
      setCacheInfo(info)
    } catch (error) {
      console.error('Failed to load cache info:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleClearExports = async () => {
    if (!confirm('Clear export cache? This will free up storage space.')) return

    setIsLoading(true)
    try {
      await clearExportCache()
      await loadCacheInfo()
      alert('Export cache cleared successfully!')
    } catch (error) {
      alert('Failed to clear cache')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClearAll = async () => {
    if (!confirm('Clear all caches? This will free up all storage space.')) return

    setIsLoading(true)
    try {
      await clearAllCaches()
      await loadCacheInfo()
      alert('All caches cleared successfully!')
    } catch (error) {
      alert('Failed to clear caches')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-heading mb-4">Settings</h2>
        <p className="text-body">Manage storage and application settings</p>
      </div>

      {/* Storage info */}
      <div className="card space-y-4">
        <h3 className="text-subheading">Storage Management</h3>

        <button
          className="btn-secondary"
          onClick={loadCacheInfo}
          disabled={isLoading}
        >
          Check Storage Usage
        </button>

        {cacheInfo && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-text-muted">Used</div>
                <div className="font-mono text-primary">
                  {formatBytes(cacheInfo.usedSize)}
                </div>
              </div>
              <div>
                <div className="text-text-muted">Available</div>
                <div className="font-mono">{formatBytes(cacheInfo.availableSize)}</div>
              </div>
              <div>
                <div className="text-text-muted">Total</div>
                <div className="font-mono">{formatBytes(cacheInfo.totalSize)}</div>
              </div>
              <div>
                <div className="text-text-muted">Usage</div>
                <div className="font-mono">
                  {cacheInfo.usagePercentage.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                className="btn-secondary"
                onClick={handleClearExports}
                disabled={isLoading}
              >
                Clear Export Cache
              </button>
              <button
                className="btn-secondary text-error"
                onClick={handleClearAll}
                disabled={isLoading}
              >
                Clear All Caches
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

