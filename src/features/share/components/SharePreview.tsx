import React, { useRef, useState, useEffect } from 'react'
import type { ShareFormat } from '../types'

export interface SharePreviewProps {
  children: React.ReactNode
  format: ShareFormat
}



export const SharePreview: React.FC<SharePreviewProps> = ({ children, format }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const updateScale = () => {
      if (containerRef.current) {
        // Find best scale to fit inside container
        const containerWidth = containerRef.current.clientWidth
        const containerHeight = containerRef.current.clientHeight

        const nativeWidth = 1080
        const nativeHeight = format === 'story' ? 1920 : format === 'portrait' ? 1350 : 1080

        const scaleX = containerWidth / nativeWidth
        const scaleY = containerHeight / nativeHeight

        // Use the smaller scale to fit the entire preview in the container, minus some padding
        setScale(Math.min(scaleX, scaleY) * 0.95)
      }
    }

    updateScale()
    window.addEventListener('resize', updateScale)
    return () => window.removeEventListener('resize', updateScale)
  }, [format])

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex items-center justify-center bg-[#E7E4DC]/20 rounded-3xl overflow-hidden relative"
    >
      {/*
        We use an inner wrapper with absolute scaling so it doesn't
        clip incorrectly or affect flex layout uncomfortably
      */}
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'center center',
          width: 1080,
          height: format === 'story' ? 1920 : format === 'portrait' ? 1350 : 1080,
          position: 'absolute',
          transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
        className="shadow-card-hover rounded-none"
      >
        {children}
      </div>
    </div>
  )
}
