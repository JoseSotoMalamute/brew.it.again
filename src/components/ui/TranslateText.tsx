/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect } from 'react'
import { useLanguage, translateUserContent } from '@/lib/i18n'
import { Languages, Loader2 } from 'lucide-react'

interface TranslateTextProps {
  text?: string
  className?: string
}

export function TranslateText({ text, className = '' }: TranslateTextProps) {
  const { language } = useLanguage()
  const [translated, setTranslated] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showTranslated, setShowTranslated] = useState(false)

  // Reset state when original text changes
  useEffect(() => {
    setTranslated(null)
    setShowTranslated(false)
  }, [text])

  if (!text || text.trim() === '') return null

  const handleTranslate = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (translated) {
      setShowTranslated(!showTranslated)
      return
    }

    setLoading(true)
    try {
      const result = await translateUserContent(text, language)
      setTranslated(result)
      setShowTranslated(true)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const displayText = showTranslated && translated ? translated : text

  return (
    <div className={`relative group/trans ${className}`}>
      <p className="whitespace-pre-line leading-relaxed">
        {displayText}
      </p>

      <div className="mt-2 flex items-center gap-2">
        <button
          onClick={handleTranslate}
          disabled={loading}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-caramel hover:text-caramel/80 transition focus:outline-none"
        >
          {loading ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Languages size={12} />
          )}
          {showTranslated
            ? (language === 'es' ? 'Ver original' : 'Show original')
            : (translated ? (language === 'es' ? 'Ver traducción' : 'Show translation') : (language === 'es' ? 'Traducir' : 'Translate'))
          }
        </button>

        {showTranslated && (
          <span className="text-[10px] text-soft/75 font-medium select-none italic">
            {language === 'es' ? 'Traducido por Google' : 'Translated by Google'}
          </span>
        )}
      </div>
    </div>
  )
}
