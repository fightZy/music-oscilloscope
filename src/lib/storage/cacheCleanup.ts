/**
 * Cache cleanup and space recovery utilities
 */

import { getStorageEstimate } from './indexedDb'

export interface CacheInfo {
  totalSize: number
  usedSize: number
  availableSize: number
  usagePercentage: number
}

/**
 * Get cache information
 */
export async function getCacheInfo(): Promise<CacheInfo> {
  const estimate = await getStorageEstimate()
  const totalSize = estimate.quota
  const usedSize = estimate.usage
  const availableSize = totalSize - usedSize
  const usagePercentage = totalSize > 0 ? (usedSize / totalSize) * 100 : 0

  return {
    totalSize,
    usedSize,
    availableSize,
    usagePercentage,
  }
}

/**
 * Clear all caches
 */
export async function clearAllCaches(): Promise<void> {
  if ('caches' in window) {
    const cacheNames = await caches.keys()
    await Promise.all(cacheNames.map((name) => caches.delete(name)))
  }
}

/**
 * Clear specific cache by name
 */
export async function clearCache(cacheName: string): Promise<boolean> {
  if ('caches' in window) {
    return await caches.delete(cacheName)
  }
  return false
}

/**
 * Clear temporary export files from cache
 */
export async function clearExportCache(): Promise<void> {
  if ('caches' in window) {
    const cacheNames = await caches.keys()
    const exportCaches = cacheNames.filter((name) => name.includes('export') || name.includes('temp'))
    await Promise.all(exportCaches.map((name) => caches.delete(name)))
  }
}

/**
 * Check if storage quota is running low (> 80%)
 */
export async function isStorageQuotaLow(): Promise<boolean> {
  const info = await getCacheInfo()
  return info.usagePercentage > 80
}

/**
 * Auto cleanup when storage is low
 */
export async function autoCleanup(): Promise<void> {
  const isLow = await isStorageQuotaLow()
  
  if (isLow) {
    console.warn('Storage quota is low, initiating auto cleanup...')
    
    // Clear export cache first (most likely to have large files)
    await clearExportCache()
    
    // If still low, clear all caches
    const stillLow = await isStorageQuotaLow()
    if (stillLow) {
      await clearAllCaches()
    }
  }
}

/**
 * Format bytes to human-readable size
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i] ?? 'Bytes'}`
}

/**
 * Get cache statistics
 */
export async function getCacheStats(): Promise<{
  cacheNames: string[]
  totalCaches: number
  storageInfo: CacheInfo
}> {
  const cacheNames = 'caches' in window ? await caches.keys() : []
  const storageInfo = await getCacheInfo()

  return {
    cacheNames,
    totalCaches: cacheNames.length,
    storageInfo,
  }
}

