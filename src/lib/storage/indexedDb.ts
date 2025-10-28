/**
 * IndexedDB storage utilities
 * For storing projects, drafts, and export history
 */

const DB_NAME = 'music-oscilloscope-db'
const DB_VERSION = 1

export interface Project {
  id: string
  name: string
  createdAt: string
  audioMeta: {
    duration: number
    sampleRate: number
    peak: number
    bpmEstimate?: number
  }
  templateId: string
  paramsSnapshot: Record<string, unknown>
  exportHistory: ExportJob[]
}

export interface ExportJob {
  id: string
  resolution: '720p' | '1080p'
  fps: 24 | 30 | 60
  bitrate: string
  platformPreset: '1:1' | '16:9' | '9:16' | '4:5'
  watermark: boolean
  progress: number
  state: 'queued' | 'running' | 'completed' | 'failed'
  filePath: string
}

export interface Draft {
  id: string
  projectId: string
  timestamp: string
  params: Record<string, unknown>
}

/**
 * Initialize IndexedDB
 */
export async function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result

      // Create object stores
      if (!db.objectStoreNames.contains('projects')) {
        const projectStore = db.createObjectStore('projects', { keyPath: 'id' })
        projectStore.createIndex('createdAt', 'createdAt', { unique: false })
      }

      if (!db.objectStoreNames.contains('drafts')) {
        const draftStore = db.createObjectStore('drafts', { keyPath: 'id' })
        draftStore.createIndex('projectId', 'projectId', { unique: false })
        draftStore.createIndex('timestamp', 'timestamp', { unique: false })
      }

      if (!db.objectStoreNames.contains('exports')) {
        const exportStore = db.createObjectStore('exports', { keyPath: 'id' })
        exportStore.createIndex('state', 'state', { unique: false })
      }
    }
  })
}

/**
 * Save project
 */
export async function saveProject(project: Project): Promise<void> {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['projects'], 'readwrite')
    const store = transaction.objectStore('projects')
    const request = store.put(project)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve()
  })
}

/**
 * Get project by ID
 */
export async function getProject(id: string): Promise<Project | undefined> {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['projects'], 'readonly')
    const store = transaction.objectStore('projects')
    const request = store.get(id)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result as Project | undefined)
  })
}

/**
 * Get all projects
 */
export async function getAllProjects(): Promise<Project[]> {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['projects'], 'readonly')
    const store = transaction.objectStore('projects')
    const request = store.getAll()

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result as Project[])
  })
}

/**
 * Delete project
 */
export async function deleteProject(id: string): Promise<void> {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['projects'], 'readwrite')
    const store = transaction.objectStore('projects')
    const request = store.delete(id)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve()
  })
}

/**
 * Save draft
 */
export async function saveDraft(draft: Draft): Promise<void> {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['drafts'], 'readwrite')
    const store = transaction.objectStore('drafts')
    const request = store.put(draft)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve()
  })
}

/**
 * Get recent drafts for a project (max 5)
 */
export async function getRecentDrafts(projectId: string, limit: number = 5): Promise<Draft[]> {
  const db = await initDB()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['drafts'], 'readonly')
    const store = transaction.objectStore('drafts')
    const index = store.index('projectId')
    const request = index.getAll(projectId)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const drafts = (request.result as Draft[])
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, limit)
      resolve(drafts)
    }
  })
}

/**
 * Delete old drafts (keep only recent 5 per project)
 */
export async function cleanupDrafts(projectId: string): Promise<void> {
  const db = await initDB()
  const allDrafts = await getRecentDrafts(projectId, 1000) // Get all
  const toDelete = allDrafts.slice(5) // Keep only 5 most recent

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['drafts'], 'readwrite')
    const store = transaction.objectStore('drafts')

    let completed = 0
    for (const draft of toDelete) {
      const request = store.delete(draft.id)
      request.onsuccess = () => {
        completed++
        if (completed === toDelete.length) {
          resolve()
        }
      }
      request.onerror = () => reject(request.error)
    }

    if (toDelete.length === 0) {
      resolve()
    }
  })
}

/**
 * Get database size estimate
 */
export async function getStorageEstimate(): Promise<{ usage: number; quota: number }> {
  if ('storage' in navigator && 'estimate' in navigator.storage) {
    const estimate = await navigator.storage.estimate()
    return {
      usage: estimate.usage ?? 0,
      quota: estimate.quota ?? 0,
    }
  }
  return { usage: 0, quota: 0 }
}

