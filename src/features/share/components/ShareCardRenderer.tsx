import React, { forwardRef } from 'react'
import type { ShareCardData, ShareFormat, ShareDensity, TemplateVariant } from '../types'
import { templates } from '../templates'

export interface ShareCardRendererProps {
  data: ShareCardData
  templateId: string
  format: ShareFormat
  density: ShareDensity
  variant: TemplateVariant
  visibleFields: Record<string, boolean>
}

// Logical dimensions matching actual formats for best quality
const FORMAT_DIMENSIONS = {
  story: { width: 1080, height: 1920 },
  portrait: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
}

export const ShareCardRenderer = forwardRef<HTMLDivElement, ShareCardRendererProps>(
  ({ data, templateId, format, density, variant, visibleFields }, ref) => {
    const template = templates.find((t) => t.id === templateId) || templates[0]
    const TemplateComponent = template.render
    const { width, height } = FORMAT_DIMENSIONS[format]

    return (
      <div
        ref={ref}
        style={{
          width: `${width}px`,
          height: `${height}px`,
          position: 'relative',
          overflow: 'hidden'
        }}
        className="share-card-renderer-root bg-white"
      >
        <TemplateComponent
          data={data}
          format={format}
          density={density}
          variant={variant}
          visibleFields={visibleFields}
        />
      </div>
    )
  }
)

ShareCardRenderer.displayName = 'ShareCardRenderer'
