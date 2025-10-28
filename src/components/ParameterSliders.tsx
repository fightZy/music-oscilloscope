/**
 * Parameter sliders and controls UI
 */

import { useI18n } from '@lib/i18n'
import type { ParameterDefinition } from '@lib/templates/params'

interface ParameterSlidersProps {
  parameters: ParameterDefinition[]
  values: Record<string, string | number>
  onChange: (key: string, value: string | number) => void
}

export default function ParameterSliders({
  parameters,
  values,
  onChange,
}: ParameterSlidersProps) {
  const { t } = useI18n()

  return (
    <div className="card">
      <h3 className="text-subheading mb-4">{t('parameters.title')}</h3>
      <div className="space-y-4">
        {parameters.map((param) => (
          <div key={param.key} className="space-y-2">
            <div className="flex-between text-sm">
              <label htmlFor={param.key} className="text-text-secondary">
                {param.label}
              </label>
              {param.type === 'number' && (
                <span className="font-mono text-primary">
                  {values[param.key]}
                </span>
              )}
            </div>

            {param.type === 'number' && (
              <input
                id={param.key}
                type="range"
                min={param.min}
                max={param.max}
                step={param.step}
                value={values[param.key] as number}
                onChange={(e) => onChange(param.key, parseFloat(e.target.value))}
                className="w-full h-2 bg-surface-hover rounded-full appearance-none cursor-pointer
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:w-4
                  [&::-webkit-slider-thumb]:h-4
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:bg-primary
                  [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-moz-range-thumb]:w-4
                  [&::-moz-range-thumb]:h-4
                  [&::-moz-range-thumb]:rounded-full
                  [&::-moz-range-thumb]:bg-primary
                  [&::-moz-range-thumb]:border-0
                  [&::-moz-range-thumb]:cursor-pointer
                "
              />
            )}

            {param.type === 'color' && (
              <input
                id={param.key}
                type="color"
                value={values[param.key] as string}
                onChange={(e) => onChange(param.key, e.target.value)}
                className="w-full h-10 rounded cursor-pointer"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

