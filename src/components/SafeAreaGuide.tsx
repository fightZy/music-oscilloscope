/**
 * Safe area indicator and alignment guide
 */

interface SafeAreaGuideProps {
  width: number
  height: number
  visible: boolean
}

export default function SafeAreaGuide({ width, height, visible }: SafeAreaGuideProps) {
  if (!visible) return null

  const safeMargin = 0.1 // 10% margin
  const safeX = width * safeMargin
  const safeY = height * safeMargin
  const safeWidth = width * (1 - 2 * safeMargin)
  const safeHeight = height * (1 - 2 * safeMargin)

  return (
    <div className="absolute inset-0 pointer-events-none">
      <svg width={width} height={height} className="w-full h-full">
        {/* Safe area border */}
        <rect
          x={safeX}
          y={safeY}
          width={safeWidth}
          height={safeHeight}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeDasharray="10,5"
          opacity="0.5"
        />
        
        {/* Center guides */}
        <line
          x1={width / 2}
          y1="0"
          x2={width / 2}
          y2={height}
          stroke="#f59e0b"
          strokeWidth="1"
          strokeDasharray="5,5"
          opacity="0.3"
        />
        <line
          x1="0"
          y1={height / 2}
          x2={width}
          y2={height / 2}
          stroke="#f59e0b"
          strokeWidth="1"
          strokeDasharray="5,5"
          opacity="0.3"
        />
      </svg>
    </div>
  )
}

