import { create } from 'zustand'

export type LanguageCode = 'es' | 'en' | 'pt'

type I18nState = {
  lang: LanguageCode
  setLang: (lang: LanguageCode) => void
}

function detectDefaultLang(): LanguageCode {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('mindlytics_lang') as LanguageCode | null
    if (saved && ['es', 'en', 'pt'].includes(saved)) return saved
    const nav = navigator.language?.toLowerCase() ?? 'es'
    if (nav.startsWith('es')) return 'es'
    if (nav.startsWith('pt')) return 'pt'
    return 'en'
  }
  return 'es'
}

export const useI18nStore = create<I18nState>((set) => ({
  lang: detectDefaultLang(),
  setLang: (lang) => {
    try {
      if (typeof window !== 'undefined') localStorage.setItem('mindlytics_lang', lang)
    } catch {}
    set({ lang })
  },
}))