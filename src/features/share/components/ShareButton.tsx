import React, { useState } from 'react'
import { Share2 } from 'lucide-react'
import type { ShareCardData } from '../types'
import { ShareEditor } from './ShareEditor'
import { createPortal } from 'react-dom'

export interface ShareButtonProps {
  data: ShareCardData
  className?: string
  variant?: 'icon' | 'full'
}

export const ShareButton: React.FC<ShareButtonProps> = ({ data, className = '', variant = 'icon' }) => {
  const [isOpen, setIsOpen] = useState(false)

  const handleOpen = () => setIsOpen(true)
  const handleClose = () => setIsOpen(false)

  return (
    <>
      {variant === 'icon' ? (
        <button
          onClick={handleOpen}
          aria-label="Compartir"
          className={`p-2 rounded-full hover:bg-black/5 transition-colors ${className}`}
        >
          <Share2 className="w-5 h-5" />
        </button>
      ) : (
        <button
          onClick={handleOpen}
          className={`flex items-center gap-2 px-4 py-2 rounded-full bg-[#151515] text-white hover:bg-black/80 transition-colors text-sm font-bold ${className}`}
        >
          <Share2 className="w-4 h-4" />
          Compartir
        </button>
      )}

      {isOpen && createPortal(
        <ShareEditor data={data} onClose={handleClose} />,
        document.body
      )}
    </>
  )
}
