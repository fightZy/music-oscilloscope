/**
 * Template registration and metadata
 */

export interface TemplateMetadata {
  id: string
  name: string
  description: string
  perfCostLevel: 'low' | 'medium' | 'high'
  defaultParams: Record<string, unknown>
}

export type RenderFunction = (
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  data: Float32Array,
  energy: number,
  width: number,
  height: number,
  params: Record<string, unknown>
) => void

export interface Template {
  metadata: TemplateMetadata
  render: RenderFunction
}

// Template registry
const templates = new Map<string, Template>()

/**
 * Register a template
 */
export function registerTemplate(template: Template): void {
  templates.set(template.metadata.id, template)
}

/**
 * Get template by ID
 */
export function getTemplate(id: string): Template | undefined {
  return templates.get(id)
}

/**
 * Get all templates
 */
export function getAllTemplates(): Template[] {
  return Array.from(templates.values())
}

/**
 * Get all template metadata
 */
export function getAllTemplateMetadata(): TemplateMetadata[] {
  return Array.from(templates.values()).map((t) => t.metadata)
}

