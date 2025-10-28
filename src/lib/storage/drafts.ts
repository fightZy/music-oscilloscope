/**
 * Auto-save drafts and recent parameters
 */

import { saveDraft, getRecentDrafts, cleanupDrafts, type Draft } from './indexedDb'

const AUTO_SAVE_INTERVAL = 30000 // 30 seconds
const MAX_DRAFTS = 5

let autoSaveTimer: ReturnType<typeof setInterval> | null = null

/**
 * Start auto-save for current project
 */
export function startAutoSave(
  projectId: string,
  getParams: () => Record<string, unknown>
): void {
  stopAutoSave()

  autoSaveTimer = setInterval(() => {
    const draft: Draft = {
      id: `draft-${Date.now()}`,
      projectId,
      timestamp: new Date().toISOString(),
      params: getParams(),
    }

    void saveDraft(draft).then(() => cleanupDrafts(projectId))
  }, AUTO_SAVE_INTERVAL)
}

/**
 * Stop auto-save
 */
export function stopAutoSave(): void {
  if (autoSaveTimer) {
    clearInterval(autoSaveTimer)
    autoSaveTimer = null
  }
}

/**
 * Get recent drafts for project
 */
export async function getRecentProjectDrafts(projectId: string): Promise<Draft[]> {
  return getRecentDrafts(projectId, MAX_DRAFTS)
}

