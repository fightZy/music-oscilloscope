import { describe, it, expect, beforeEach } from 'vitest'
import { useStore } from '@lib/state/store'
import type { LoadedAudio } from '@services/audioLoader'
import type { Template } from '@lib/state/store'

describe('Store', () => {
  beforeEach(() => {
    // Reset store before each test
    useStore.getState().reset()
  })

  describe('Initial State', () => {
    it('should have correct initial state', () => {
      const state = useStore.getState()

      expect(state.loadedAudio).toBeNull()
      expect(state.isPlaying).toBe(false)
      expect(state.currentTime).toBe(0)
      expect(state.duration).toBe(0)
      expect(state.currentProject).toBeNull()
      expect(state.recentProjects).toEqual([])
      expect(state.selectedTemplate).toBeNull()
      expect(state.availableTemplates).toEqual([])
      expect(state.currentExport).toBeNull()
      expect(state.exportQueue).toEqual([])
      expect(state.isLoading).toBe(false)
      expect(state.error).toBeNull()
    })

    it('should have initial template params', () => {
      const state = useStore.getState()

      expect(state.templateParams).toBeDefined()
      expect(state.templateParams.color).toBe('#3b82f6')
      expect(state.templateParams.thickness).toBe(2)
      expect(state.templateParams.sensitivity).toBe(1.0)
      expect(state.templateParams.decay).toBe(0.1)
      expect(state.templateParams.background).toBe('#0f172a')
    })
  })

  describe('Audio State Management', () => {
    it('should set loaded audio', () => {
      const mockAudio: LoadedAudio = {
        audioBuffer: {} as AudioBuffer,
        metadata: {
          duration: 120,
          sampleRate: 44100,
          numberOfChannels: 2,
          peak: 0.8,
        },
      }

      useStore.getState().setLoadedAudio(mockAudio)
      const state = useStore.getState()

      expect(state.loadedAudio).toBe(mockAudio)
      expect(state.duration).toBe(120)
      expect(state.currentTime).toBe(0)
      expect(state.isPlaying).toBe(false)
    })

    it('should set playing state', () => {
      useStore.getState().setIsPlaying(true)
      expect(useStore.getState().isPlaying).toBe(true)

      useStore.getState().setIsPlaying(false)
      expect(useStore.getState().isPlaying).toBe(false)
    })

    it('should set current time', () => {
      useStore.getState().setCurrentTime(45.5)
      expect(useStore.getState().currentTime).toBe(45.5)
    })
  })

  describe('Template State Management', () => {
    it('should set selected template', () => {
      const mockTemplate: Template = {
        id: 'test-template',
        name: 'Test Template',
        description: 'A test template',
        parameters: {
          color: '#ff0000',
          thickness: 3,
          sensitivity: 1.5,
          decay: 0.2,
          background: '#000000',
        },
        perfCostLevel: 'medium',
      }

      useStore.getState().setSelectedTemplate(mockTemplate)
      expect(useStore.getState().selectedTemplate).toBe(mockTemplate)
    })

    it('should update template params', () => {
      useStore.getState().setTemplateParams({ color: '#ff0000' })
      expect(useStore.getState().templateParams.color).toBe('#ff0000')

      useStore.getState().setTemplateParams({ thickness: 5 })
      expect(useStore.getState().templateParams.thickness).toBe(5)
    })

    it('should merge template params', () => {
      const initialParams = useStore.getState().templateParams

      useStore.getState().setTemplateParams({ color: '#00ff00', thickness: 4 })

      const updatedParams = useStore.getState().templateParams
      expect(updatedParams.color).toBe('#00ff00')
      expect(updatedParams.thickness).toBe(4)
      expect(updatedParams.sensitivity).toBe(initialParams.sensitivity)
      expect(updatedParams.decay).toBe(initialParams.decay)
    })

    it('should set available templates', () => {
      const templates: Template[] = [
        {
          id: 't1',
          name: 'Template 1',
          description: 'First template',
          parameters: {
            color: '#ff0000',
            thickness: 2,
            sensitivity: 1.0,
            decay: 0.1,
            background: '#000000',
          },
          perfCostLevel: 'low',
        },
        {
          id: 't2',
          name: 'Template 2',
          description: 'Second template',
          parameters: {
            color: '#00ff00',
            thickness: 3,
            sensitivity: 1.5,
            decay: 0.2,
            background: '#ffffff',
          },
          perfCostLevel: 'high',
        },
      ]

      useStore.getState().setAvailableTemplates(templates)
      expect(useStore.getState().availableTemplates).toEqual(templates)
    })
  })

  describe('Export State Management', () => {
    it('should set current export', () => {
      const mockExport = {
        id: 'export-1',
        resolution: '1080p' as const,
        fps: 30 as const,
        bitrate: '5000k',
        platformPreset: '16:9' as const,
        watermark: false,
        progress: 0,
        state: 'queued' as const,
        filePath: '',
      }

      useStore.getState().setCurrentExport(mockExport)
      expect(useStore.getState().currentExport).toBe(mockExport)
    })

    it('should add to export queue', () => {
      const export1 = {
        id: 'export-1',
        resolution: '1080p' as const,
        fps: 30 as const,
        bitrate: '5000k',
        platformPreset: '16:9' as const,
        watermark: false,
        progress: 0,
        state: 'queued' as const,
        filePath: '',
      }

      const export2 = {
        id: 'export-2',
        resolution: '720p' as const,
        fps: 24 as const,
        bitrate: '3000k',
        platformPreset: '9:16' as const,
        watermark: true,
        progress: 0,
        state: 'queued' as const,
        filePath: '',
      }

      useStore.getState().addToExportQueue(export1)
      useStore.getState().addToExportQueue(export2)

      const queue = useStore.getState().exportQueue
      expect(queue).toHaveLength(2)
      expect(queue[0]).toBe(export1)
      expect(queue[1]).toBe(export2)
    })

    it('should remove from export queue', () => {
      // Reset store and ensure clean state
      useStore.getState().reset()
      
      // Verify queue is empty
      expect(useStore.getState().exportQueue).toHaveLength(0)

      const export1 = {
        id: 'export-remove-test',
        resolution: '1080p' as const,
        fps: 30 as const,
        bitrate: '5000k',
        platformPreset: '16:9' as const,
        watermark: false,
        progress: 0,
        state: 'queued' as const,
        filePath: '',
      }

      useStore.getState().addToExportQueue(export1)
      expect(useStore.getState().exportQueue).toHaveLength(1)

      useStore.getState().removeFromExportQueue('export-remove-test')
      expect(useStore.getState().exportQueue).toHaveLength(0)
    })
  })

  describe('UI State Management', () => {
    it('should set loading state', () => {
      useStore.getState().setIsLoading(true)
      expect(useStore.getState().isLoading).toBe(true)

      useStore.getState().setIsLoading(false)
      expect(useStore.getState().isLoading).toBe(false)
    })

    it('should set error state', () => {
      useStore.getState().setError('Test error')
      expect(useStore.getState().error).toBe('Test error')

      useStore.getState().setError(null)
      expect(useStore.getState().error).toBeNull()
    })
  })

  describe('Reset', () => {
    it('should reset all state', () => {
      // Set some state
      useStore.getState().setIsPlaying(true)
      useStore.getState().setCurrentTime(50)
      useStore.getState().setTemplateParams({ color: '#ff0000' })
      useStore.getState().setIsLoading(true)
      useStore.getState().setError('Error')

      // Reset
      useStore.getState().reset()

      // Check all state is reset
      const state = useStore.getState()
      expect(state.loadedAudio).toBeNull()
      expect(state.isPlaying).toBe(false)
      expect(state.currentTime).toBe(0)
      expect(state.duration).toBe(0)
      expect(state.currentProject).toBeNull()
      expect(state.selectedTemplate).toBeNull()
      expect(state.currentExport).toBeNull()
      expect(state.isLoading).toBe(false)
      expect(state.error).toBeNull()
      expect(state.templateParams.color).toBe('#3b82f6')
    })
  })

  describe('Project State Management', () => {
    it('should set current project', () => {
      const mockProject = {
        id: 'project-1',
        name: 'Test Project',
        createdAt: new Date().toISOString(),
        audioMeta: {
          duration: 120,
          sampleRate: 44100,
          peak: 0.8,
        },
        templateId: 'template-1',
        paramsSnapshot: {},
        exportHistory: [],
      }

      useStore.getState().setCurrentProject(mockProject)
      expect(useStore.getState().currentProject).toBe(mockProject)
    })

    it('should set recent projects', () => {
      const projects = [
        {
          id: 'p1',
          name: 'Project 1',
          createdAt: new Date().toISOString(),
          audioMeta: { duration: 60, sampleRate: 44100, peak: 0.5 },
          templateId: 't1',
          paramsSnapshot: {},
          exportHistory: [],
        },
        {
          id: 'p2',
          name: 'Project 2',
          createdAt: new Date().toISOString(),
          audioMeta: { duration: 90, sampleRate: 44100, peak: 0.7 },
          templateId: 't2',
          paramsSnapshot: {},
          exportHistory: [],
        },
      ]

      useStore.getState().setRecentProjects(projects)
      expect(useStore.getState().recentProjects).toEqual(projects)
    })
  })
})

