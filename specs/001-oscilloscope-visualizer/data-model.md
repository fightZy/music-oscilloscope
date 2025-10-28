# Data Model

## Entities

### Project
- id, name, createdAt
- audioMeta: duration, sampleRate, peak, bpmEstimate?
- templateId, paramsSnapshot, exportHistory[]

### Template
- id, name, parameters: color, thickness, sensitivity, decay, background, camera
- perfCostLevel

### ExportJob
- id, resolution, fps, bitrate, platformPreset, watermark, progress, state, filePath

## Relationships
- Project 1 - n ExportJob
- Project references Template by id

## Validation Rules
- Upload size ≤ 200MB
- Preview first frame ≤ 3s
- A/V sync < 80ms on export

