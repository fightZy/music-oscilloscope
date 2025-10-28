/**
 * Copyright compliance consent modal (before export)
 */

import { useState } from 'react'

interface CopyrightConsentModalProps {
  isOpen: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function CopyrightConsentModal({
  isOpen,
  onConfirm,
  onCancel,
}: CopyrightConsentModalProps) {
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const [agreedToCopyright, setAgreedToCopyright] = useState(false)

  const canProceed = agreedToTerms && agreedToCopyright

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex-center bg-background/80 backdrop-blur-sm">
      <div className="card max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="space-y-6">
          {/* Header */}
          <div>
            <h2 className="text-heading mb-2">版权合规声明</h2>
            <p className="text-body">
              在导出视频前，请仔细阅读并同意以下条款。
            </p>
          </div>

          {/* Content */}
          <div className="space-y-4 text-sm">
            <div className="p-4 bg-background-secondary rounded-lg space-y-3">
              <h3 className="font-semibold text-text-primary">音频版权</h3>
              <p className="text-text-secondary">
                您确认拥有所上传音频的合法使用权，或已获得版权所有者的授权。未经授权使用受版权保护的音频可能违反相关法律法规。
              </p>
            </div>

            <div className="p-4 bg-background-secondary rounded-lg space-y-3">
              <h3 className="font-semibold text-text-primary">使用责任</h3>
              <p className="text-text-secondary">
                您对使用本工具生成的视频内容承担全部责任。请确保您的使用符合所在地区的法律法规，并尊重他人的知识产权。
              </p>
            </div>

            <div className="p-4 bg-background-secondary rounded-lg space-y-3">
              <h3 className="font-semibold text-text-primary">本地处理</h3>
              <p className="text-text-secondary">
                所有音频处理和视频生成完全在您的浏览器本地完成，不会上传到任何服务器。您的文件和数据始终保持私密。
              </p>
            </div>
          </div>

          {/* Checkboxes */}
          <div className="space-y-3">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={agreedToCopyright}
                onChange={(e) => setAgreedToCopyright(e.target.checked)}
                className="mt-1 w-4 h-4 accent-primary cursor-pointer"
              />
              <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">
                我确认拥有所上传音频的合法使用权，或已获得相关授权
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-1 w-4 h-4 accent-primary cursor-pointer"
              />
              <span className="text-sm text-text-secondary group-hover:text-text-primary transition-colors">
                我已阅读并同意上述条款，对生成内容的使用承担全部责任
              </span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              className="btn-secondary flex-1"
              onClick={onCancel}
            >
              取消
            </button>
            <button
              className={`btn-primary flex-1 ${
                !canProceed ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              onClick={onConfirm}
              disabled={!canProceed}
            >
              确认并导出
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

