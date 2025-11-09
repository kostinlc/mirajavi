import React, { createContext, useContext, useEffect, useMemo } from 'react'
import { useI18nStore, type LanguageCode } from '../store/i18n'
import { translations } from '../i18n/translations'

type LanguageContextType = {
  lang: LanguageCode
  setLang: (lang: LanguageCode) => void
  t: (key: string) => string
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const lang = useI18nStore((s) => s.lang)
  const setLang = useI18nStore((s) => s.setLang)

  useEffect(() => {
    try {
      document.documentElement.lang = lang
    } catch {}
  }, [lang])

  const t = useMemo(() => {
    const dict = translations[lang] || translations.es
    return (key: string) => dict[key] ?? key
  }, [lang])

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>
  )
}

export const useLanguage = () => {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider')
  return ctx
}