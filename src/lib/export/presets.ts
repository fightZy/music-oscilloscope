/**
 * Platform presets for social media
 */

export interface PlatformPreset {
  id: string
  name: string
  aspectRatio: string
  width: number
  height: number
  recommended: {
    fps: 24 | 30 | 60
    bitrate: number // Mbps
  }
}

export const PLATFORM_PRESETS: PlatformPreset[] = [
  {
    id: '16:9',
    name: 'YouTube / Desktop (16:9)',
    aspectRatio: '16:9',
    width: 1920,
    height: 1080,
    recommended: { fps: 30, bitrate: 8 },
  },
  {
    id: '9:16',
    name: 'TikTok / Instagram Reels (9:16)',
    aspectRatio: '9:16',
    width: 1080,
    height: 1920,
    recommended: { fps: 30, bitrate: 6 },
  },
  {
    id: '1:1',
    name: 'Instagram Post (1:1)',
    aspectRatio: '1:1',
    width: 1080,
    height: 1080,
    recommended: { fps: 30, bitrate: 5 },
  },
  {
    id: '4:5',
    name: 'Instagram Portrait (4:5)',
    aspectRatio: '4:5',
    width: 1080,
    height: 1350,
    recommended: { fps: 30, bitrate: 6 },
  },
]

export function getPresetById(id: string): PlatformPreset | undefined {
  return PLATFORM_PRESETS.find((p) => p.id === id)
}

export function getAllPresets(): PlatformPreset[] {
  return PLATFORM_PRESETS
}

