# Music Oscilloscope

Web-based music oscilloscope visualizer with auto-generated shareable videos.

## Features

- 🎵 Upload audio files (MP3, WAV, OGG, M4A)
- 📊 Real-time oscilloscope visualization
- 🎨 Multiple visualization templates
- ⚙️ Customizable parameters
- 📹 One-click video export
- 🔒 100% local processing - privacy first
- 🌐 i18n support (中文/English)

## Quick Start

### Prerequisites

- Node.js 18+
- pnpm 8+

### Installation

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

Open browser at `http://localhost:5173`

### Build

```bash
pnpm build
```

### Testing

```bash
# Unit & component tests
pnpm test

# Test with UI
pnpm test:ui

# Coverage
pnpm test:coverage

# E2E tests
pnpm e2e
```

## Tech Stack

- **Frontend**: React 18 + TypeScript 5
- **Build Tool**: Vite 5
- **Styling**: UnoCSS
- **Audio**: Web Audio API
- **Rendering**: Canvas 2D + OffscreenCanvas (when available)
- **Export**: MediaRecorder → WebCodecs → ffmpeg.wasm (fallback)
- **Testing**: Vitest + React Testing Library + Playwright

## Performance Targets

- First frame preview: ≤ 3s
- Preview FPS: ≥ 30fps (desktop) / ≥ 24fps (mobile)
- A/V sync: < 80ms deviation
- Default export: 1080p @ 30fps

## License

MIT

