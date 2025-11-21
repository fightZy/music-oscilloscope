/**
 * Lightweight state management
 * For project, template, export, and layout state
 */

import { create } from 'zustand'
import type { Project, ExportJob } from '../storage/indexedDb'
import type { LoadedAudio } from '@services/audioLoader'
import type { LayoutConfiguration, ScreenSizeRange } from '@specs/002-optimize-layout/contracts/layout-api'
import { 
  loadLayoutConfiguration, 
  saveLayoutConfiguration, 
  getDefaultLayoutConfiguration 
} from '../storage/layoutStorage'

export interface Template {
  id: string
  name: string
  description: string
  thumbnail?: string
  parameters: TemplateParameters
  perfCostLevel: 'low' | 'medium' | 'high'
}

export interface TemplateParameters {
  color: string
  thickness: number
  sensitivity: number
  decay: number
  background: string
  camera?: {
    zoom: number
    rotation: number
  }
}

export interface AppState {
  // Audio state
  loadedAudio: LoadedAudio | null
  isPlaying: boolean
  currentTime: number
  duration: number

  // Project state
  currentProject: Project | null
  recentProjects: Project[]

  // Template state
  selectedTemplate: Template | null
  templateParams: TemplateParameters
  availableTemplates: Template[]

  // Export state
  currentExport: ExportJob | null
  exportQueue: ExportJob[]

  // Layout state
  layoutConfiguration: LayoutConfiguration

  // UI state
  isLoading: boolean
  error: string | null

  // Actions
  setLoadedAudio: (audio: LoadedAudio | null) => void
  setIsPlaying: (playing: boolean) => void
  setCurrentTime: (time: number) => void
  
  setCurrentProject: (project: Project | null) => void
  setRecentProjects: (projects: Project[]) => void
  
  setSelectedTemplate: (template: Template | null) => void
  setTemplateParams: (params: Partial<TemplateParameters>) => void
  setAvailableTemplates: (templates: Template[]) => void
  
  setCurrentExport: (exportJob: ExportJob | null) => void
  addToExportQueue: (exportJob: ExportJob) => void
  removeFromExportQueue: (exportId: string) => void
  
  // Layout actions
  setLayoutConfiguration: (config: Partial<LayoutConfiguration>) => void
  saveLayoutPreferences: () => void
  loadLayoutPreferences: (screenSizeRange: ScreenSizeRange) => void
  
  setIsLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  
  reset: () => void
}

const initialTemplateParams: TemplateParameters = {
  color: '#3b82f6',
  thickness: 2,
  sensitivity: 1.0,
  decay: 0.1,
  background: '#0f172a',
}

// 初始化布局配置
const initLayoutConfig = (): LayoutConfiguration => {
  const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 1920
  const screenSizeRange: ScreenSizeRange = 
    screenWidth >= 1920 ? 'large' : 
    screenWidth >= 1366 ? 'medium' : 
    'small'
  
  const saved = loadLayoutConfiguration()
  return saved || getDefaultLayoutConfiguration(screenSizeRange)
}

export const useStore = create<AppState>((set, get) => ({
  // Initial state
  loadedAudio: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,

  currentProject: null,
  recentProjects: [],

  selectedTemplate: null,
  templateParams: initialTemplateParams,
  availableTemplates: [],

  currentExport: null,
  exportQueue: [],

  layoutConfiguration: initLayoutConfig(),

  isLoading: false,
  error: null,

  // Actions
  setLoadedAudio: (audio) => set(() => ({
    loadedAudio: audio,
    duration: audio?.metadata.duration ?? 0,
    currentTime: 0,
    isPlaying: false,
  })),

  setIsPlaying: (playing) => set({ isPlaying: playing }),

  setCurrentTime: (time) => set({ currentTime: time }),

  setCurrentProject: (project) => set({ currentProject: project }),

  setRecentProjects: (projects) => set({ recentProjects: projects }),

  setSelectedTemplate: (template) => set({ selectedTemplate: template }),

  setTemplateParams: (params) => set((state) => ({
    templateParams: { ...state.templateParams, ...params },
  })),

  setAvailableTemplates: (templates) => set({ availableTemplates: templates }),

  setCurrentExport: (exportJob) => set({ currentExport: exportJob }),

  addToExportQueue: (exportJob) => set((state) => ({
    exportQueue: [...state.exportQueue, exportJob],
  })),

  removeFromExportQueue: (exportId) => set((state) => ({
    exportQueue: state.exportQueue.filter((job) => job.id !== exportId),
  })),

  // Layout actions
  setLayoutConfiguration: (config) => set((state) => ({
    layoutConfiguration: {
      ...state.layoutConfiguration,
      ...config,
      lastUpdated: Date.now(),
    },
  })),

  saveLayoutPreferences: () => {
    const { layoutConfiguration } = get()
    saveLayoutConfiguration(layoutConfiguration)
  },

  loadLayoutPreferences: (screenSizeRange) => {
    const saved = loadLayoutConfiguration()
    if (saved) {
      set({ layoutConfiguration: saved })
    } else {
      set({ layoutConfiguration: getDefaultLayoutConfiguration(screenSizeRange) })
    }
  },

  setIsLoading: (loading) => set({ isLoading: loading }),

  setError: (error) => set({ error }),

  reset: () => set({
    loadedAudio: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    currentProject: null,
    recentProjects: [],
    selectedTemplate: null,
    templateParams: initialTemplateParams,
    availableTemplates: [],
    currentExport: null,
    exportQueue: [],
    layoutConfiguration: initLayoutConfig(),
    isLoading: false,
    error: null,
  }),
}))

