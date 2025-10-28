/**
 * Template picker UI
 */

import { useI18n } from '@lib/i18n'
import type { TemplateMetadata } from '@lib/templates'

interface TemplatePickerProps {
  templates: TemplateMetadata[]
  selectedTemplateId: string | null
  onSelectTemplate: (id: string) => void
}

export default function TemplatePicker({
  templates,
  selectedTemplateId,
  onSelectTemplate,
}: TemplatePickerProps) {
  const { t } = useI18n()

  return (
    <div className="card">
      <h3 className="text-subheading mb-4">{t('templates.title')}</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {templates.map((template) => (
          <button
            key={template.id}
            className={`
              p-4 rounded-lg border-2 transition-all text-left
              ${selectedTemplateId === template.id
                ? 'border-primary bg-primary/10'
                : 'border-surface-hover hover:border-primary/50 hover:bg-surface-hover'
              }
            `}
            onClick={() => onSelectTemplate(template.id)}
          >
            <div className="font-semibold text-text-primary mb-1">
              {template.name}
            </div>
            <div className="text-caption text-xs">
              {template.description}
            </div>
            <div className={`
              mt-2 inline-block px-2 py-0.5 rounded text-xs
              ${template.perfCostLevel === 'low' ? 'bg-success/20 text-success' :
                template.perfCostLevel === 'medium' ? 'bg-warning/20 text-warning' :
                'bg-error/20 text-error'}
            `}>
              {template.perfCostLevel}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

